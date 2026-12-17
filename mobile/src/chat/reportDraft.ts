import { categories } from '../types/report';
import type { ReportInput } from '../services/offlineSyncService';
import { canonicalLaPazReference } from './laPazLandmarks';

export type TextReportDraft = {
  id: string;
  title: string;
  description: string;
  category: ReportInput['category'];
  location: string;
  useCurrentLocation: boolean;
};

const normalize = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

export function mentionsCurrentLocation(value: string) {
  return /\b(en mi (ubicacion|posicion|localizacion)( actual)?|aqui donde estoy|en este (lugar|punto))\b/.test(
    normalize(value)
  );
}

export function extractLocationReference(value: string, standalone = false) {
  const street =
    '(?:(?:la|el|l)\\s+)?(?:av\\.?\\s|avenida\\s|calle\\s|plaza\\s|zona\\s|esquina\\s|ruta\\s)';
  const match =
    value.match(
      new RegExp('\\b(?:en|sobre|por|de)\\s+(' + street + '.*)', 'i')
    ) ??
    (standalone
      ? value.trim().match(new RegExp('^(' + street + '.*)', 'i'))
      : null);
  const reference = (match?.[1] ?? '').replace(
    /^l\s+(?=avenida|calle|plaza|zona|ruta)/i,
    'la '
  );
  const narrative = reference.match(
    /\s+entre\s+(?:dos|tres|varios|un|una)\s+(.+)$/i
  );
  const landmark = narrative?.[1].match(
    /\b(?:a la altura de(?:l)?|cerca de(?:l)?|junto a(?:l)?)\s+.+/i
  )?.[0];
  return canonicalLaPazReference(
    (narrative
      ? reference.slice(0, narrative.index) + (landmark ? ' ' + landmark : '')
      : reference
    )
      .replace(
        /\s+(?:sin (?:funcionamiento|funcionar|luz)|que no (?:funciona|funcionan|enciende)|no (?:funciona|funcionan|enciende)|(?:est[aá]|est[aá]n) (?:apagado|dañado|roto|averiado)s?)\b.*$/i,
        ''
      )
      .replace(
        /[,;]?\s+(?:chocaron|colisionaron|ocurri[oó]|sucedi[oó]|hubo|pas[oó])\b.*$/i,
        ''
      )
      .replace(
        /\s+entre\s+(?:dos|tres|varios|un|una)\s+(?:autom[oó]viles|veh[ií]culos|autos|coches|motos).*$/i,
        ''
      )
      .trim()
      .slice(0, 300)
  );
}

function summarizeProblem(
  value: string,
  address: string,
  category: ReportInput['category']
) {
  const subject = value.match(
    /\b(sem[aá]foro|bache|luminaria|alcantarilla|poste)\b/i
  )?.[0];
  const state = value.match(
    /\b(sin funcionamiento|sin funcionar|no funciona|no enciende|est[aá] apagado|est[aá] dañado|est[aá] roto)\b/i
  )?.[0];
  if (subject && state) {
    const heading =
      normalize(subject) === 'semaforo'
        ? 'Semáforo'
        : subject[0].toUpperCase() + subject.slice(1);
    return (
      heading +
      ' ' +
      state.toLowerCase() +
      (address ? ' en ' + address : '')
    ).slice(0, 100);
  }
  const cleaned = value
    .replace(
      /^(?:(?:quiero|necesito|deseo|voy a)\s+)?(?:reportar|denunciar|registrar)\s+/i,
      ''
    )
    .replace(/^(?:pas[oó]|hubo|hay|ocurri[oó]|sucedi[oó]|se produjo)\s+/i, '')
    .replace(/^(?:un|una)\s+/i, '')
    .replace(
      /\s+entre\s+(?:dos|tres|varios|un|una)\s+(?:autom[oó]viles|veh[ií]culos|autos|coches|motos).*$/i,
      ''
    )
    .replace(/[.!]+$/, '')
    .trim();
  if (!cleaned)
    return categories.find(([key]) => key === category)?.[1] ?? 'Incidente';
  return (cleaned[0].toUpperCase() + cleaned.slice(1)).slice(0, 100);
}

function describeProblem(value: string) {
  const cleaned = value
    .replace(
      /^(?:quiero|necesito|deseo|voy a)\s+(?:reportar|denunciar|registrar)\s+(?:un|una)\s+/i,
      ''
    )
    .trim();
  return cleaned ? cleaned[0].toUpperCase() + cleaned.slice(1) : value;
}

// Only prepare a draft for a description of an incident. Questions remain chat messages.
export function parseReportDraft(
  text: string,
  id: string,
  inReportFlow = false
): TextReportDraft | null {
  const value = text.trim();
  const plain = normalize(value);
  if (
    !value ||
    /[¿?]/.test(value) ||
    /\b(si|supongamos|hipoteticamente|no (?:hay|hubo|paso|ocurrio|sucedio))\b/.test(
      plain
    )
  )
    return null;
  if (
    !/\b(paso|hubo|hay|ocurrio|sucedio|reportar|reporto|veo|acaba de|se produjo|chocaron|colisionaron|se incendi[oó])\b/.test(
      plain
    ) &&
    !inReportFlow &&
    !/^(accidente|choque|incendio|bache|inundacion|bloqueo|robo)\s+(en|cerca|por|de|entre)\b/.test(
      plain
    )
  )
    return null;
  const rules: [ReportInput['category'], RegExp][] = [
    ['incendio', /\b(incendio|fuego|humo|fuga de gas)\b/],
    [
      'accidente',
      /\b(accidente|choque|chocaron|colision|colisionaron|atropello|vuelco)\b/,
    ],
    ['inundacion', /\b(inundacion|inundado|inundada)\b/],
    ['bloqueo', /\b(bloqueo|via cortada)\b/],
    ['infraestructura', /\b(bache|luminaria|semaforo|alcantarilla|poste)\b/],
    ['delito', /\b(robo|asalto|hurto)\b/],
  ];
  const category = rules.find(([, pattern]) => pattern.test(plain))?.[0];
  if (!category) return null;
  const current = mentionsCurrentLocation(value);
  const address = current ? '' : extractLocationReference(value, inReportFlow);
  return {
    id,
    category,
    description: describeProblem(value).slice(0, 1000),
    location: address.slice(0, 300),
    title: summarizeProblem(value, address, category),
    useCurrentLocation: current,
  };
}
