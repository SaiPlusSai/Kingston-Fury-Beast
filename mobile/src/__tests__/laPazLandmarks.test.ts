import { searchDraftPlaces } from '../chat/resolveDraftLocation';
import { api } from '../api/client';

jest.mock('../api/client', () => ({ api: { get: jest.fn() } }));
jest.mock('expo-location', () => ({
  reverseGeocodeAsync: jest.fn(),
  geocodeAsync: jest.fn(),
}));

test('finds Plaza San Francisco in La Paz without an AWS connection', async () => {
  const places = await searchDraftPlaces('la plaza san francisco');
  expect(places).toEqual([
    {
      label: 'Plaza San Francisco, La Paz',
      latitude: -16.496083333333335,
      longitude: -68.13711111111111,
    },
  ]);
  expect(api.get).not.toHaveBeenCalled();
});
