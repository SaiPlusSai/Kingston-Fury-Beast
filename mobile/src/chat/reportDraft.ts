import { categories } from '../types/report';
import type { ReportInput } from '../services/offlineSyncService';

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
    value.match(new RegExp('\\b(?:en|sobre|por)\\s+(' + street + '.*)', 'i')) ??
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
  return (
    narrative
      ? reference.slice(0, narrative.index) + (landmark ? ' ' + landmark : '')
      : reference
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
    .slice(0, 300);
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
  const label =
    categories.find(([key]) => key === category)?.[1] ?? 'Incidente';
  return {
    id,
    category,
    description: value.slice(0, 1000),
    location: address.slice(0, 300),
    title: (label + (address ? ' en ' + address : '')).slice(0, 100),
    useCurrentLocation: current,
  };
}
