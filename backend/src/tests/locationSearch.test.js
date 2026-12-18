const assert = require('node:assert/strict');
const { test } = require('node:test');
const location = require('../aws/location.service');
const { searchPlacesSchema } = require('../validators/location.validator');

test('La Paz search validates scope and filters AWS results', async (t) => {
  assert.equal(searchPlacesSchema.validate({ q: 'Poeta', area: 'la-paz' }).error, undefined);
  assert.ok(searchPlacesSchema.validate({ q: 'Poeta', area: 'other' }).error);
  const oldIndex = location.placeIndex;
  const oldClient = location.client;
  t.after(() => {
    location.placeIndex = oldIndex;
    location.client = oldClient;
  });
  location.placeIndex = 'test-index';
  let input;
  location.client = {
    send: async (command) => {
      input = command.input;
      return {
        Results: [
          { Place: { Label: 'Av. del Poeta', Geometry: { Point: [-68.12, -16.51] } } },
          { Place: { Label: 'Otra ciudad', Geometry: { Point: [-67.1, -17.4] } } },
          { Place: { Label: 'Sin punto' } },
        ],
      };
    },
  };
  const results = await location.searchPlaces('Av. del Poeta', 5, 'la-paz');
  assert.deepEqual(input.FilterCountries, ['BOL']);
  assert.deepEqual(input.FilterBBox, [-68.22, -16.61, -68.04, -16.4]);
  assert.equal(results.length, 1);
  assert.equal(results[0].label, 'Av. del Poeta');
});
