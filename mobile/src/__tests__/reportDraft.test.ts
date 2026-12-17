import { parseReportDraft } from '../chat/reportDraft';

test('extracts an editable accident draft and the street reference', () => {
  const text =
    'Paso un accidente en la Av costanera cerca del teleferico celeste entre dos automoviles';
  expect(parseReportDraft(text, 'draft-1')).toEqual({
    id: 'draft-1',
    category: 'accidente',
    description: text,
    title: 'Accidente en la Av costanera cerca del teleferico celeste',
    location: 'la Av costanera cerca del teleferico celeste',
    useCurrentLocation: false,
  });
});

test('requests current location only when explicitly mentioned', () => {
  expect(
    parseReportDraft(
      'En mi ubicación actual pasó un choque entre dos autos',
      'draft-2'
    )
  ).toMatchObject({
    category: 'accidente',
    location: '',
    useCurrentLocation: true,
  });
  expect(
    parseReportDraft('Hay un bache en la calle Comercio', 'draft-3')
  ).toMatchObject({
    category: 'infraestructura',
    location: 'la calle Comercio',
    useCurrentLocation: false,
  });
});

test('recognizes a theft described in first person and extracts its landmark', () => {
  const text = 'Me robaron el celular cerca de la Plaza Murillo';
  expect(parseReportDraft(text, 'draft-4')).toMatchObject({
    category: 'delito',
    description: text,
    title: 'Delito / robo en la Plaza Murillo',
    location: 'la Plaza Murillo',
    useCurrentLocation: false,
  });
});

test('leaves questions and hypothetical events to the assistant', () => {
  expect(parseReportDraft('¿Qué hago si hay un accidente?', 'x')).toBeNull();
  expect(parseReportDraft('Si ocurre un incendio, ¿qué hago?', 'x')).toBeNull();
  expect(parseReportDraft('Reportar incidente', 'x')).toBeNull();
  expect(
    parseReportDraft('No hubo un accidente en la avenida', 'x')
  ).toBeNull();
});
