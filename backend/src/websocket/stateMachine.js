const { GetCommand, PutCommand, DeleteCommand } = require('@aws-sdk/lib-dynamodb');
const { getDynamoDbDocClient } = require('../aws/clients');
const { env } = require('../config/env');
const { v4: uuidv4, v5: uuidv5 } = require('uuid');
const { generateGeminiReply } = require('../services/gemini.service');
const reportService = require('../services/report.service');
const locationService = require('../aws/location.service');
const { REPORT_CATEGORIES } = require('../constants/reportCategories');
const { zones } = require('../../data/predictions/zones.json');

/**
 * Chat creation state machine states:
 * IDLE -> ASK_CATEGORY -> ASK_DESCRIPTION -> ASK_LOCATION -> ASK_PHOTO -> CONFIRM -> DONE | CANCELLED
 */
const STATES = {
  IDLE: 'IDLE',
  ASK_CATEGORY: 'ASK_CATEGORY',
  ASK_DESCRIPTION: 'ASK_DESCRIPTION',
  ASK_LOCATION: 'ASK_LOCATION',
  ASK_PHOTO: 'ASK_PHOTO',
  CONFIRM: 'CONFIRM',
  DONE: 'DONE',
  CANCELLED: 'CANCELLED',
};

const CATEGORIES = {
  1: 'Seguridad / Robo',
  2: 'Accidente de Tránsito',
  3: 'Infraestructura / Bache / Luminaria',
  4: 'Incendio / Fuga de gas',
  5: 'Emergencia Médica',
  6: 'Otro',
};

const VALID_CATEGORIES = Object.values(CATEGORIES);
const LOCATION_ACTIONS = [
  'Usar mi ubicación',
  ...zones.map((zone) => `Macrodistrito ${zone.zoneName}`),
];
const CATEGORY_CODES = Object.fromEntries(
  Object.values(CATEGORIES).map((label, i) => [
    label,
    [
      REPORT_CATEGORIES.CRIME,
      REPORT_CATEGORIES.ACCIDENT,
      REPORT_CATEGORIES.INFRASTRUCTURE,
      REPORT_CATEGORIES.FIRE,
      REPORT_CATEGORIES.OTHER,
      REPORT_CATEGORIES.OTHER,
    ][i],
  ]),
);

async function resolveCoordinates(location) {
  const gps =
    /^(?:GPS:\s*)?\[?\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\]?(?:\s+-\s+.+)?$/i.exec(
      location,
    );
  const district = location
    .replace(/^macrodistrito\s+/i, '')
    .replace(/\s*\([^)]+\)$/, '')
    .trim();
  const matched = zones.find(
    (zone) => zone.zoneName.localeCompare(district, 'es', { sensitivity: 'base' }) === 0,
  );
  if (matched) {
    return {
      latitude: matched.centerLatitude,
      longitude: matched.centerLongitude,
      location: `Ubicación aproximada: macrodistrito ${matched.zoneName}`,
    };
  }
  const [place] = gps
    ? [{ latitude: Number(gps[1]), longitude: Number(gps[2]) }]
    : await locationService.searchPlaces(location, 1);
  if (
    Math.abs(place?.latitude) <= 90 &&
    Math.abs(place?.longitude) <= 180 &&
    Number.isFinite(place.latitude) &&
    Number.isFinite(place.longitude)
  ) {
    return { latitude: place.latitude, longitude: place.longitude };
  }
  return null;
}

/**
 * Categorizes citizen input into one of the 6 canonical categories
 * via exact match, regex heuristics, or Gemini Flash LLM.
 */
async function resolveCategory(rawText) {
  const text = (rawText || '').trim();
  if (!text) return null;

  const lower = text.toLowerCase();

  // Exclude greetings and pleasantries from being categorized as incidents
  if (
    /^(hola+|holi|holis|buenos?\s+d[ií]as?|buenas?|buen\s*d[ií]a|hey|saludos|que\s+tal|c[oó]mo\s+est[aá]s)/i.test(
      lower,
    )
  ) {
    return null;
  }

  // 1. Exact numeric option
  const catKey = text.replace(/[^0-9]/g, '');
  if (catKey && CATEGORIES[catKey]) {
    return CATEGORIES[catKey];
  }

  // 2. Direct exact or prefix matches
  if (/^(seguridad|robo|asalto)/i.test(lower)) return 'Seguridad / Robo';
  if (/^(accidente|tr[aá]nsito|choque)/i.test(lower)) return 'Accidente de Tránsito';
  if (/^(infraestructura|bache|luminaria|foco)/i.test(lower))
    return 'Infraestructura / Bache / Luminaria';
  if (/^(incendio|fuga|fuego|gas)/i.test(lower)) return 'Incendio / Fuga de gas';
  if (/^(m[eé]dica|salud|herido|ambulancia)/i.test(lower)) return 'Emergencia Médica';
  if (/^(otro|ningun)/i.test(lower)) return 'Otro';

  // 3. Fast keyword & heuristic patterns
  if (/\b(incendio|fuego|quema|fuga.*gas|gas|garrafa|humo|explosi[oó]n)\b/i.test(lower)) {
    return 'Incendio / Fuga de gas';
  }
  if (
    /\b(accidente|choque|colisi[oó]n|atropell|vuelco|tr[aá]nsito|veh[ií]cul|minib[uú]s|auto|motocicleta|moto)\b/i.test(
      lower,
    )
  ) {
    return 'Accidente de Tránsito';
  }
  if (
    /\b(bache|hueco|luminaria|foco|poste|alcantarilla|tuber[ií]a|acera|pavimento|alumbrado|sem[aá]foro|agua|inundaci[oó]n|derrumbe)\b/i.test(
      lower,
    )
  ) {
    return 'Infraestructura / Bache / Luminaria';
  }
  if (
    /\b(robo|asalto|ladr[oó]n|ladrones|robando|robaron|atraco|seguridad|delincuen|arma|pandill|hurto|violenc|agres)\b/i.test(
      lower,
    )
  ) {
    return 'Seguridad / Robo';
  }
  if (/\b(m[eé]dic|salud|herid[oa]|ambulancia|desmay|infarto|enferm[oa]|sangr)\b/i.test(lower)) {
    return 'Emergencia Médica';
  }

  // 4. Natural language semantic classification via Gemini LLM
  if (text.length > 4) {
    try {
      const prompt = `Analiza el siguiente texto de un ciudadano que describe un incidente urbano en La Paz: "${text}".
Clasifícalo en exactamente una de estas categorías oficiales:
- Seguridad / Robo
- Accidente de Tránsito
- Infraestructura / Bache / Luminaria
- Incendio / Fuga de gas
- Emergencia Médica
- Otro

Instrucción estricta: Devuelve ÚNICAMENTE el nombre exacto de la categoría seleccionada, sin texto adicional ni comillas.`;

      const aiReply = await generateGeminiReply(prompt);
      if (aiReply) {
        for (const cat of VALID_CATEGORIES) {
          if (
            aiReply.toLowerCase().includes(cat.toLowerCase()) ||
            cat.toLowerCase().includes(aiReply.trim().toLowerCase())
          ) {
            return cat;
          }
        }
      }
    } catch (e) {
      // Fallback below
    }
    return 'Otro';
  }

  return null;
}

// In-memory fallback for local dev/testing without active AWS credentials
const localMemorySessions = new Map();

async function getSession(userId) {
  try {
    const docClient = getDynamoDbDocClient();
    const res = await docClient.send(
      new GetCommand({
        TableName: env.dynamodb.chatSessionsTable,
        Key: { sessionId: `session_${userId}` },
      }),
    );
    const session = res.Item || localMemorySessions.get(`session_${userId}`) || null;
    if (session && session.updatedAt) {
      const ageMs = Date.now() - new Date(session.updatedAt).getTime();
      if (ageMs > 15 * 60 * 1000) {
        await deleteSession(userId);
        return null;
      }
    }
    return session;
  } catch (err) {
    return localMemorySessions.get(`session_${userId}`) || null;
  }
}

async function saveSession(userId, sessionData) {
  const item = {
    sessionId: `session_${userId}`,
    userId,
    ...sessionData,
    ttl: Math.floor(Date.now() / 1000) + 30 * 60,
    updatedAt: new Date().toISOString(),
  };

  localMemorySessions.set(`session_${userId}`, item);

  try {
    const docClient = getDynamoDbDocClient();
    await docClient.send(
      new PutCommand({
        TableName: env.dynamodb.chatSessionsTable,
        Item: item,
      }),
    );
  } catch (err) {
    // In local dev without credentials, in-memory store keeps it alive
  }
}

async function deleteSession(userId) {
  localMemorySessions.delete(`session_${userId}`);
  try {
    const docClient = getDynamoDbDocClient();
    await docClient.send(
      new DeleteCommand({
        TableName: env.dynamodb.chatSessionsTable,
        Key: { sessionId: `session_${userId}` },
      }),
    );
  } catch (err) {
    // Silently continue
  }
}

/**
 * Advance the state machine with user input
 */
async function processReportStep(userId, message) {
  const text = (message || '').trim();

  // Allow user to cancel at any moment
  if (/^(cancelar|salir|abortar|stop)/i.test(text)) {
    await deleteSession(userId);
    return {
      state: STATES.CANCELLED,
      text: '❌ El proceso de reporte ha sido cancelado. ¿En qué más te puedo colaborar?',
      suggestedActions: ['Reportar incidente', 'Menú principal'],
    };
  }

  let session = await getSession(userId);

  if (!session || session.state === STATES.IDLE) {
    // Start flow -> Ask Category
    session = {
      state: STATES.ASK_CATEGORY,
      draft: { clientRequestId: uuidv4() },
    };
    await saveSession(userId, session);

    return {
      state: STATES.ASK_CATEGORY,
      text: `📝 **Nuevo Reporte de Incidente** (Paso 1 de 5)\n\nPor favor selecciona el número de la categoría que mejor describa el hecho:\n\n1️⃣ Seguridad / Robo\n2️⃣ Accidente de Tránsito\n3️⃣ Infraestructura / Bache / Luminaria\n4️⃣ Incendio / Fuga de gas\n5️⃣ Emergencia Médica\n6️⃣ Otro\n\n*(Escribe "cancelar" en cualquier momento si deseas salir)*`,
      suggestedActions: [
        '1. Seguridad',
        '2. Accidente',
        '3. Infraestructura',
        '4. Incendio',
        '5. Médica',
      ],
    };
  }

  // Handle current state
  switch (session.state) {
    case STATES.ASK_CATEGORY: {
      const selectedCategory = await resolveCategory(text);

      if (!selectedCategory) {
        return {
          state: STATES.ASK_CATEGORY,
          text: `⚠️ Por favor selecciona una opción válida (1 al 6) o descríbela en tus palabras:\n\n1️⃣ Seguridad / Robo\n2️⃣ Accidente de Tránsito\n3️⃣ Infraestructura / Bache / Luminaria\n4️⃣ Incendio / Fuga de gas\n5️⃣ Emergencia Médica\n6️⃣ Otro`,
          suggestedActions: [
            '1. Seguridad',
            '2. Accidente',
            '3. Infraestructura',
            '4. Incendio',
            '5. Médica',
            '6. Otro',
          ],
        };
      }

      session.draft.category = selectedCategory;
      session.state = STATES.ASK_DESCRIPTION;
      await saveSession(userId, session);

      return {
        state: STATES.ASK_DESCRIPTION,
        text: `✅ Categoría asignada: **${selectedCategory}**\n\n📝 (Paso 2 de 5) **Describe brevemente lo que sucedió:**\n*(Ejemplo: Choque entre dos minibuses con derrame de combustible cerca del semáforo)*`,
        suggestedActions: ['Continuar', 'Cancelar'],
      };
    }

    case STATES.ASK_DESCRIPTION: {
      if (text.length < 5) {
        return {
          state: STATES.ASK_DESCRIPTION,
          text: `⚠️ La descripción es muy breve. Por favor ingresa al menos unas palabras detallando lo sucedido:`,
        };
      }

      session.draft.description = text;
      session.state = STATES.ASK_LOCATION;
      await saveSession(userId, session);

      return {
        state: STATES.ASK_LOCATION,
        text: '📍 **¿Dónde ocurrió el incidente?** Comparte tu GPS, elige un macrodistrito aproximado o escribe la dirección.',
        suggestedActions: LOCATION_ACTIONS,
      };
    }

    case STATES.ASK_LOCATION: {
      if (text.length < 3) {
        return {
          state: STATES.ASK_LOCATION,
          text: `⚠️ Por favor ingresa una dirección o referencia clara:`,
        };
      }

      const coordinates = await resolveCoordinates(text);
      if (!coordinates) {
        return {
          state: STATES.ASK_LOCATION,
          text: 'No pude ubicar el incidente. Comparte tu GPS o selecciona un macrodistrito.',
          suggestedActions: LOCATION_ACTIONS,
        };
      }
      Object.assign(session.draft, coordinates, { location: coordinates.location || text });
      session.state = STATES.ASK_PHOTO;
      await saveSession(userId, session);

      return {
        state: STATES.ASK_PHOTO,
        text: `📷 (Paso 4 de 5) **Evidencia fotográfica (Opcional):**\n\n¿Deseas adjuntar una imagen?\n1️⃣ No tengo foto por el momento\n2️⃣ Enlace o URL de la foto\n\n*(Escribe "1" para continuar sin foto)*`,
        suggestedActions: ['1. Continuar sin foto'],
      };
    }

    case STATES.ASK_PHOTO: {
      if (text === '1' || /no|ninguna|sin foto|continuar|omitir/i.test(text)) {
        session.draft.photoUrl = null;
      } else {
        session.draft.photoUrl = text;
      }

      session.state = STATES.CONFIRM;
      await saveSession(userId, session);

      const d = session.draft;
      return {
        state: STATES.CONFIRM,
        text: `📋 (Paso 5 de 5) **Confirma los datos de tu reporte:**\n\n• **Categoría:** ${d.category}\n• **Descripción:** ${d.description}\n• **Ubicación:** ${d.location}\n• **Foto:** ${d.photoUrl ? 'Adjuntada' : 'Sin foto'}\n\n¿Todo es correcto? Responde **"SÍ"** para enviar el reporte o **"CANCELAR"** para anular.`,
        suggestedActions: ['SÍ, confirmar y enviar', 'Cancelar'],
      };
    }

    case STATES.CONFIRM: {
      if (/^(si|sí|confirmar|correcto|ok|enviar|yes)/i.test(text)) {
        const draft = session.draft;
        const coordinates = Number.isFinite(draft.latitude)
          ? draft
          : await resolveCoordinates(draft.location);
        if (!coordinates) {
          session.state = STATES.ASK_LOCATION;
          await saveSession(userId, session);
          return {
            state: session.state,
            text: 'Comparte el GPS o selecciona un macrodistrito para guardar el reporte.',
            suggestedActions: LOCATION_ACTIONS,
          };
        }
        const clientRequestId =
          draft.clientRequestId ||
          uuidv5(JSON.stringify([userId, session.updatedAt, draft]), uuidv5.URL);
        let report;
        try {
          report = await reportService.createReport(userId, {
            clientRequestId,
            title: `${draft.category} en ${draft.location}`,
            category: CATEGORY_CODES[draft.category] || REPORT_CATEGORIES.OTHER,
            description: draft.description,
            location: draft.location,
            latitude: coordinates.latitude,
            longitude: coordinates.longitude,
            imageUrl: draft.photoUrl || null,
          });
        } catch (saveErr) {
          console.error('Chat report confirmation failed:', saveErr.name);
          return {
            state: STATES.CONFIRM,
            text: 'No pude confirmar que se haya guardado el reporte. Conservé tus datos. Pulsa «Sí» para reintentar.',
            suggestedActions: ['SÍ, confirmar y enviar', 'Cancelar'],
          };
        }

        await deleteSession(userId);
        const { reportId } = report;

        return {
          state: STATES.DONE,
          reportId,
          text: `🎉 **¡Reporte registrado exitosamente!**\n\nTu número de seguimiento es: **#${reportId}**\n\nPuedes consultar el estado escribiendo *"estado de reporte ${reportId}"*.`,
          suggestedActions: ['Ver mis reportes', 'Menú principal'],
        };
      } else {
        await deleteSession(userId);
        return {
          state: STATES.CANCELLED,
          text: `❌ El reporte ha sido cancelado. Puedes iniciar uno nuevo cuando gustes.`,
          suggestedActions: ['Reportar incidente', 'Menú principal'],
        };
      }
    }

    default: {
      await deleteSession(userId);
      return {
        state: STATES.IDLE,
        text: `Comando no reconocido. ¿En qué te puedo ayudar?`,
      };
    }
  }
}

module.exports = {
  STATES,
  CATEGORIES,
  getSession,
  saveSession,
  deleteSession,
  processReportStep,
};
