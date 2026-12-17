import { categories } from '../types/report';
import {
  cleanLocationReference,
  extractLocationReference,
  mentionsCurrentLocation,
  summarizeProblem,
  type TextReportDraft,
} from './reportDraft';
import type { ReportInput } from '../services/offlineSyncService';

type Category = ReportInput['category'];
export type GuidedReport =
  | { step: 'category' }
  | { step: 'description'; category: Category }
  | { step: 'location'; category: Category; description: string };

export const guidedCategoryActions = categories.map(([, label]) => label);
export const guidedLocationActions = [
  'Usar mi ubicación actual',
  'Elegir en el mapa',
];

export function guidedPrompt(flow: GuidedReport) {
  switch (flow.step) {
    case 'category':
      return {
        text: 'Cuéntame qué ocurrió y dónde, o elige una categoría. Paso 1 de 4.',
        actions: [...guidedCategoryActions, 'Escribir libremente', 'Cancelar'],
      };
    case 'description':
      return {
        text: 'Paso 2 de 4 · Describe qué ocurrió y los detalles importantes.',
        actions: ['Atrás', 'Cancelar'],
      };
    case 'location':
      return {
        text: 'Paso 3 de 4 · Escribe la dirección o referencia, usa tu ubicación actual o elige el punto en el mapa.',
        actions: [...guidedLocationActions, 'Atrás', 'Cancelar'],
      };
  }
}

type GuidedResult =
  | { kind: 'next'; flow: GuidedReport }
  | { kind: 'retry'; message: string }
  | { kind: 'review'; draft: TextReportDraft };

export function advanceGuided(
  flow: GuidedReport,
  input: string,
  id: string
): GuidedResult {
  const value = input.trim();
  if (flow.step === 'category') {
    const normalized = value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
    const index = categories.findIndex(
      ([key, label], i) =>
        normalized === String(i + 1) ||
        normalized === key ||
        normalized ===
          label
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
    );
    if (index < 0)
      return {
        kind: 'retry',
        message: 'Elige una categoría o escribe el incidente completo.',
      };
    return {
      kind: 'next',
      flow: { step: 'description', category: categories[index][0] },
    };
  }
  if (flow.step === 'description') {
    if (value.length < 20)
      return {
        kind: 'retry',
        message: 'Añade una descripción de al menos 20 caracteres.',
      };
    return {
      kind: 'next',
      flow: { step: 'location', category: flow.category, description: value },
    };
  }
  const current =
    mentionsCurrentLocation(value) ||
    /^usar mi ubicaci[oó]n actual$/i.test(value);
  const map = /^elegir en el mapa$/i.test(value);
  if (!current && !map && value.length < 3)
    return {
      kind: 'retry',
      message: 'Escribe una referencia de ubicación o elige una opción.',
    };
  const location =
    current || map
      ? ''
      : cleanLocationReference(extractLocationReference(value, true) || value);
  if (!current && !map && location.length < 3)
    return {
      kind: 'retry',
      message: 'Indica una dirección o referencia más clara.',
    };
  return {
    kind: 'review',
    draft: {
      id,
      category: flow.category,
      description: flow.description,
      title: summarizeProblem(flow.description, '', flow.category),
      location,
      useCurrentLocation: current,
      ...(map ? { openMap: true } : {}),
    },
  };
}
