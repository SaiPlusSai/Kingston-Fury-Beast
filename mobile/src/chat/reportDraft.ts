import { categories } from '../types/report';
import type { ReportInput } from '../services/offlineSyncService';

export type TextReportDraft = {
  id: string;
  title: string;
  description: string;
  category?: ReportInput['category'];
  location: string;
  useCurrentLocation: boolean;
};

const normalize = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

// Only prepare a draft for a description of an incident. Questions remain chat messages.
export function parseReportDraft(
  text: string,
  id: string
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
    !/\b(paso|hubo|hay|ocurrio|sucedio|reportar|reporto|veo|acaba de|se produjo|robaron|asaltaron|hurtaron|atropellaron|se llevaron|me quitaron)\b/.test(
      plain
    ) &&
    !/^(accidente|choque|incendio|bache|inundacion|bloqueo|robo)\s+(en|cerca|por)\b/.test(
      plain
    )
  )
    return null;
  const rules: [ReportInput['category'], RegExp][] = [
    ['incendio', /\b(incendio|fuego|humo|fuga de gas)\b/],
    ['accidente', /\b(accidente|choque|colision|atropello|vuelco)\b/],
    ['inundacion', /\b(inundacion|inundado|inundada)\b/],
    ['bloqueo', /\b(bloqueo|via cortada)\b/],
    ['infraestructura', /\b(bache|luminaria|semaforo|alcantarilla|poste)\b/],
    [
      'delito',
      /\b(robo|robaron|robado|robada|asalto|asaltaron|hurto|hurtaron|atraco|atracaron)\b/,
    ],
  ];
  const category = rules.find(([, pattern]) => pattern.test(plain))?.[0];
  if (!category) return null;
  const current =
    /\b(en mi (ubicacion|posicion|localizacion)( actual)?|aqui donde estoy|en este (lugar|punto))\b/.test(
      plain
    );
  const address = current
    ? ''
    : (
        value.match(
          /\b(?:en|sobre|por|cerca de|frente a|a la altura de)\s+((?:(?:la|el)\s+)?(?:av\.?\s|avenida\s|calle\s|plaza\s|zona\s|esquina\s|ruta\s).*)/i
        )?.[1] ?? ''
      )
        .replace(
          /\s+entre\s+(?:dos|tres|varios|un|una)\s+(?:autom[oó]viles|veh[ií]culos|autos|coches|motos).*$/i,
          ''
        )
        .trim();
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
