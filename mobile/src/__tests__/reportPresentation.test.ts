import { parseReportDraft } from '../chat/reportDraft';
import { reportPresentation } from '../chat/reportPresentation';

const description =
  'Bloqueo en la avenida Armentia esquina colon, bloqueo de vías violento de chóferes del transporte pesado';

test('separates the problem summary from the intersection', () => {
  expect(parseReportDraft(description, 'draft')).toMatchObject({
    category: 'bloqueo',
    title: 'Bloqueo vial violento por chóferes del transporte pesado',
    location: 'la avenida Armentia esquina colon',
    description,
  });
});

test('presents a previously saved contaminated report without changing its data', () => {
  const report = {
    title: description.slice(0, 100),
    description,
    location:
      'la avenida Armentia esquina colon, bloqueo de vías violento de chóferes del transporte pesado',
    category: 'bloqueo',
  };
  const original = { ...report };
  expect(reportPresentation(report)).toEqual({
    title: 'Bloqueo vial violento por chóferes del transporte pesado',
    location: 'la avenida Armentia esquina colon',
  });
  expect(report).toEqual(original);
});

test('preserves a deliberately written title and a normal address', () => {
  expect(
    reportPresentation({
      title: 'Corte de tránsito',
      description: 'La vía está cerrada.',
      location: 'Avenida Armentia, esquina Colón',
      category: 'bloqueo',
    })
  ).toEqual({
    title: 'Corte de tránsito',
    location: 'Avenida Armentia, esquina Colón',
  });
});

test('separates a cause after an address without a comma', () => {
  expect(
    parseReportDraft('Bloqueo en avenida Armentia por transportistas', 'draft')
  ).toMatchObject({
    title: 'Bloqueo por transportistas',
    location: 'avenida Armentia',
  });
});
