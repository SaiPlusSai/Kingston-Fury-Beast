import { api } from './client';

export type Coordinates = { latitude: number; longitude: number };

export type NearbyIncident = Coordinates & {
  reportId: string;
  title: string;
  category: string;
  distanceKm: number;
  createdAt: string;
};

type Page<T> = {
  data: T[];
  pagination: { total: number; hasNextPage: boolean };
};

type Success<T> = { success: true; data: T };

export const nearbyRadiusKm = 5;
export const markerLimit = 100;

export async function getNearbyReports(
  center: Coordinates,
  signal: AbortSignal,
  page = 1
) {
  const response = await api.get<Success<Page<NearbyIncident>>>(
    '/reports/nearby',
    {
      params: { ...center, radiusKm: nearbyRadiusKm, limit: markerLimit, page },
      signal,
    }
  );
  return response.data.data;
}

export async function countNearbyToday(
  center: Coordinates,
  first: Page<NearbyIncident>,
  signal: AbortSignal,
  now = new Date()
) {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  let count = 0;
  let page = first;
  for (let number = 1; ; number += 1) {
    count += page.data.filter(({ createdAt }) => {
      const date = new Date(createdAt);
      return date >= start && date < end;
    }).length;
    if (!page.pagination.hasNextPage) return count;
    page = await getNearbyReports(center, signal, number + 1);
  }
}

export async function countActiveReports(signal: AbortSignal) {
  const pages = await Promise.all(
    ['pending', 'in_progress', 'dispatched'].map((status) =>
      api.get<Success<Page<unknown>>>('/reports', {
        params: { status, limit: 1 },
        signal,
      })
    )
  );
  return pages.reduce(
    (total, page) => total + page.data.data.pagination.total,
    0
  );
}

export async function countUnreadAlerts(signal: AbortSignal) {
  const { data } = await api.get<Success<{ type: string }[]>>(
    '/notifications',
    {
      params: { unreadOnly: 'true' },
      signal,
    }
  );
  return data.data.filter(({ type }) => type === 'alert').length;
}
