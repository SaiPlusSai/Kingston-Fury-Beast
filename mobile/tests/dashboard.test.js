import { api } from '../src/api/client';
import {
  countActiveReports,
  countNearbyToday,
  countUnreadAlerts,
  getNearbyReports,
} from '../src/api/dashboard';
import {
  closestIncidents,
  elapsedTime,
  formatDistance,
} from '../src/components/dashboard/incidentPresentation';

jest.mock('../src/api/client', () => ({ api: { get: jest.fn() } }));

const center = { latitude: -16.498, longitude: -68.135 };
const signal = new AbortController().signal;
const response = (data) => ({ data: { success: true, data } });

beforeEach(() => jest.resetAllMocks());

test('uses real contract field names and a 5 km radius for nearby reports', async () => {
  const page = { data: [], pagination: { total: 0, hasNextPage: false } };
  api.get.mockResolvedValue(response(page));
  await expect(getNearbyReports(center, signal)).resolves.toBe(page);
  expect(api.get).toHaveBeenCalledWith('/reports/nearby', {
    params: { ...center, radiusKm: 5, limit: 100, page: 1 },
    signal,
  });
});

test('counts nearby reports across every page of the local calendar day', async () => {
  const now = new Date(2026, 11, 15, 13);
  const report = (day, hour = 0) => ({
    createdAt: new Date(2026, 11, day, hour).toISOString(),
  });
  const first = {
    data: [report(14, 23), report(15)],
    pagination: { hasNextPage: true },
  };
  api.get.mockResolvedValue(
    response({
      data: [report(15, 23), report(16)],
      pagination: { hasNextPage: false },
    })
  );
  await expect(countNearbyToday(center, first, signal, now)).resolves.toBe(2);
  expect(api.get.mock.calls[0][1].params.page).toBe(2);
});

test('adds only active status totals and counts unread emergency alerts separately', async () => {
  api.get
    .mockResolvedValueOnce(response({ pagination: { total: 2 } }))
    .mockResolvedValueOnce(response({ pagination: { total: 4 } }))
    .mockResolvedValueOnce(response({ pagination: { total: 1 } }))
    .mockResolvedValueOnce(response([{ type: 'info' }, { type: 'alert' }]));
  await expect(countActiveReports(signal)).resolves.toBe(7);
  await expect(countUnreadAlerts(signal)).resolves.toBe(1);
  expect(
    api.get.mock.calls
      .slice(0, 3)
      .map(([path, options]) => [path, options.params.status])
  ).toEqual([
    ['/reports', 'pending'],
    ['/reports', 'in_progress'],
    ['/reports', 'dispatched'],
  ]);
  expect(api.get).toHaveBeenLastCalledWith('/notifications', {
    params: { unreadOnly: 'true' },
    signal,
  });
});

test('uses the nearest ten, keeps input unchanged and presents distance and elapsed time', () => {
  const items = Array.from({ length: 12 }, (_, index) => ({
    distanceKm: 12 - index,
  }));
  expect(closestIncidents(items).map(({ distanceKm }) => distanceKm)).toEqual([
    1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
  ]);
  expect(items[0].distanceKm).toBe(12);
  expect(formatDistance(0.15)).toBe('150 m');
  expect(formatDistance(1.5)).toBe('1.5 km');
  const now = new Date('2026-12-15T15:00:00Z').getTime();
  expect(elapsedTime('2026-12-15T14:42:00Z', now)).toBe('Hace 18 min');
  expect(elapsedTime('2026-12-14T14:42:00Z', now)).toBe('Hace 1 día');
});
