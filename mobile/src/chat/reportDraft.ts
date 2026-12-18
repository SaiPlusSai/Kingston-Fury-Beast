import { categories } from '../types/report';
import type { ReportInput } from '../services/offlineSyncService';
import { canonicalLaPazReference } from './laPazLandmarks';

export type TextReportDraft = {
  id: string;
  title: string;
  description: string;
  category?: ReportInput['category'];
  location: string;
  useCurrentLocation: boolean;
  openMap?: boolean;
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
      new RegExp(
        '\\b(?:en|sobre|por|cerca de|frente a|a la altura de|de)\\s+(' +
          street +
          '.*)',
        'i'
      )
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
  return cleanLocationReference(
    narrative
      ? reference.slice(0, narrative.index) + (landmark ? ' ' + landmark : '')
      : reference
  );
}

// Keep address components and remove a following incident description.
export function cleanLocationReference(reference: string) {
  return canonicalLaPazReference(
    reference
      .replace(
        /[,;]\s*(?=(?:un |una )?(?:bloqueo|accidente|incendio|inundaci[oó]n|choque|bache|sem[aá]foro|robo|hay|hubo|ocurri[oó])\b).*$/i,
        ''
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
        /\s+(?:por (?:ch[oó]feres|transportistas)|debido a|causado por|provocado por|bloqueo de v[ií]as)\b.*$/i,
        ''
      )
      .replace(
        /\s+entre\s+(?:dos|tres|varios|un|una)\s+(?:autom[oó]viles|veh[ií]culos|autos|coches|motos).*$/i,
        ''
      )
      .trim()
      .replace(/[,;]+$/, '')
      .trim()
      .slice(0, 300)
  );
}

function shortenTitle(value: string) {
  const title = value.trim().replace(/[.,;:!]+$/, '');
  if (title.length <= 80) return title;
  const boundary = title.lastIndexOf(' ', 77);
  return (boundary > 35 ? title.slice(0, boundary) : title.slice(0, 77)) + '…';
}

export function summarizeProblem(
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
    return shortenTitle(
      heading + ' ' + state.toLowerCase() + (address ? ' en ' + address : '')
    );
  }
  const clauses = value
    .split(/[,;\n]+/)
    .map((part) => part.trim())
    .filter(Boolean);
  const keywords: Record<ReportInput['category'], RegExp> = {
    bloqueo: /\b(bloqueo|v[ií]a cortada)\b/i,
    accidente: /\b(accidente|choque|colisi[oó]n|atropello)\b/i,
    incendio: /\b(incendio|fuego|humo|fuga de gas)\b/i,
    inundacion: /\b(inundaci[oó]n|inundado|inundada)\b/i,
    infraestructura: /\b(bache|luminaria|sem[aá]foro|alcantarilla|poste)\b/i,
    delito: /\b(robo|asalto|hurto)\b/i,
    otros: /$^/,
  };
  const matching = clauses.filter((part) => keywords[category].test(part));
  // Repeated incident clauses often contain the actual problem after the address.
  const source = matching.length > 1 ? matching[matching.length - 1] : value;
  let cleaned = source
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
    .replace(/^bloqueo de v[ií]as\b/i, 'Bloqueo vial')
    .replace(/\bde (ch[oó]feres|transportistas)\b/i, 'por $1')
    .trim();
  if (address) {
    const index = cleaned.toLowerCase().indexOf(address.toLowerCase());
    if (index > 0) {
      const following = cleaned.slice(index + address.length).trim();
      const preceding = cleaned.slice(0, index);
      if (
        following &&
        /\b(?:en|sobre|por|cerca de|frente a|a la altura de|de)\s+$/i.test(
          preceding
        )
      ) {
        cleaned =
          preceding.replace(
            /\s*\b(?:en|sobre|por|cerca de|frente a|a la altura de|de)\s+$/i,
            ''
          ) +
          ' ' +
          following;
      }
    }
  }
  if (!cleaned)
    return categories.find(([key]) => key === category)?.[1] ?? 'Incidente';
  return shortenTitle(cleaned[0].toUpperCase() + cleaned.slice(1));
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
): (TextReportDraft & { category: ReportInput['category'] }) | null {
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
    !/\b(paso|hubo|hay|ocurrio|sucedio|reportar|reporto|veo|acaba de|se produjo|chocaron|colisionaron|se incendio|robaron|asaltaron|hurtaron|atropellaron|se llevaron|me quitaron)\b/.test(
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
      /\b(accidente|choque|chocaron|colision|colisionaron|atropello|atropellaron|vuelco)\b/,
    ],
    ['inundacion', /\b(inundacion|inundado|inundada)\b/],
    ['bloqueo', /\b(bloqueo|via cortada)\b/],
    ['infraestructura', /\b(bache|luminaria|semaforo|alcantarilla|poste)\b/],
    [
      'delito',
      /\b(robo|robaron|robado|robada|asalto|asaltaron|hurto|hurtaron|atraco|atracaron|se llevaron|me quitaron)\b/,
    ],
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
