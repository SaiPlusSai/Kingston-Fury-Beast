import { api } from '../src/api/client';
import {
  countActiveReports,
  countCityToday,
  countNearbyToday,
  countUnreadAlerts,
  getNearbyReports,
  getCityIncidents,
  distanceKm,
} from '../src/api/dashboard';
import {
  closestIncidents,
  recentIncidents,
  elapsedTime,
  formatDistance,
} from '../src/components/dashboard/incidentPresentation';

jest.mock('../src/api/client', () => ({ api: { get: jest.fn() } }));

const center = { latitude: -16.498, longitude: -68.135 };
const signal = new AbortController().signal;
const response = (data) => ({ data: { success: true, data } });

beforeEach(() => jest.resetAllMocks());

test('uses the web city markers endpoint without a radius or owner filter', async () => {
  const markers = [
    {
      id: 'far',
      title: 'Incidente lejano',
      category: 'accidente',
      latitude: -16.7,
      longitude: -68.2,
      createdAt: '2026-12-17T15:00:00Z',
    },
    {
      id: 'near',
      title: 'Incidente cercano',
      category: 'bloqueo',
      ...center,
      createdAt: '2026-12-16T15:00:00Z',
    },
  ];
  api.get.mockResolvedValue(
    response([
      ...markers,
      markers[0],
      { ...markers[0], id: 'invalid', latitude: 91 },
    ])
  );
  const incidents = await getCityIncidents(center, signal);
  expect(api.get).toHaveBeenCalledWith('/location/markers', { signal });
  expect(incidents.map((item) => item.reportId)).toEqual(['far', 'near']);
  expect(incidents[0].distanceKm).toBeGreaterThan(5);
  expect(incidents[1].distanceKm).toBe(0);
  expect(distanceKm(center, center)).toBe(0);
  expect(recentIncidents(incidents).map((item) => item.reportId)).toEqual([
    'far',
    'near',
  ]);
  expect(countCityToday(incidents, new Date('2026-12-17T18:00:00Z'))).toBe(1);
});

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

test('preserves web marker aliases and verification metadata', async () => {
  api.get.mockResolvedValue(
    response({
      markers: [
        {
          reportId: 'alias',
          lat: -16.5,
          lng: -68.1,
          title: 'Semáforo averiado',
          category: 'infraestructura',
          created_at: '2026-12-17T10:00:00Z',
          status: 'pending',
          priority: 'critical',
          upvotesCount: 3,
          description: 'Sin luz',
        },
      ],
    })
  );
  const [incident] = await getCityIncidents(center, signal);
  expect(incident).toMatchObject({
    reportId: 'alias',
    latitude: -16.5,
    longitude: -68.1,
    status: 'pending',
    priority: 'critical',
    upvotesCount: 3,
    description: 'Sin luz',
    createdAt: '2026-12-17T10:00:00Z',
  });
});

test('filters public incidents by category and status without losing resolved reports', () => {
  const {
    filterMapIncidents,
  } = require('../src/components/dashboard/incidentPresentation');
  const items = [
    {
      reportId: 'critical',
      category: 'accidente',
      priority: 'critical',
      status: 'pending',
      upvotesCount: 3,
    },
    { reportId: 'resolved', category: 'incendio', status: 'resolved' },
    { reportId: 'hidden', category: 'accidente', status: 'cancelled' },
    { reportId: 'pending', category: 'accidente', status: 'pending' },
  ];
  expect(
    filterMapIncidents(items, 'all', 'all').map((x) => x.reportId)
  ).toEqual(['critical', 'resolved', 'pending']);
  expect(
    filterMapIncidents(items, 'accidente', 'verified').map((x) => x.reportId)
  ).toEqual(['critical']);
  expect(
    filterMapIncidents(items, 'all', 'pending').map((x) => x.reportId)
  ).toEqual(['pending']);
  expect(
    filterMapIncidents(items, 'all', 'resolved').map((x) => x.reportId)
  ).toEqual(['resolved']);
});
