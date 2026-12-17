import {
  advanceGuided,
  guidedPrompt,
  type GuidedReport,
} from '../chat/guidedReport';

test('guides category, description and location into a review draft', () => {
  const first: GuidedReport = { step: 'category' };
  expect(guidedPrompt(first).actions).toContain('Accidente');
  const category = advanceGuided(first, 'Accidente', 'id');
  expect(category).toEqual({
    kind: 'next',
    flow: { step: 'description', category: 'accidente' },
  });
  const description = advanceGuided(
    { step: 'description', category: 'accidente' },
    'Dos automóviles chocaron y obstruyen la vía.',
    'id'
  );
  expect(description.kind).toBe('next');
  if (description.kind !== 'next') throw new Error('Expected location step');
  const result = advanceGuided(description.flow, 'Plaza San Francisco', 'id');
  expect(result).toMatchObject({
    kind: 'review',
    draft: {
      category: 'accidente',
      location: 'Plaza San Francisco',
      useCurrentLocation: false,
      description: 'Dos automóviles chocaron y obstruyen la vía.',
    },
  });
});

test('supports GPS and manual map selection without inventing coordinates', () => {
  const flow: GuidedReport = {
    step: 'location',
    category: 'bloqueo',
    description: 'La vía está bloqueada por vehículos.',
  };
  expect(advanceGuided(flow, 'Usar mi ubicación actual', 'id')).toMatchObject({
    kind: 'review',
    draft: { useCurrentLocation: true, location: '' },
  });
  expect(advanceGuided(flow, 'Elegir en el mapa', 'id')).toMatchObject({
    kind: 'review',
    draft: { openMap: true, location: '' },
  });
});

test('rejects invalid steps without advancing', () => {
  expect(advanceGuided({ step: 'category' }, '99', 'id').kind).toBe('retry');
  expect(
    advanceGuided({ step: 'description', category: 'otros' }, 'hola', 'id').kind
  ).toBe('retry');
  expect(
    advanceGuided(
      {
        step: 'location',
        category: 'otros',
        description: 'Incidente con detalles suficientes.',
      },
      'x',
      'id'
    ).kind
  ).toBe('retry');
});
