import { api } from './client';
import { isAxiosError } from 'axios';

export type Coordinates = { latitude: number; longitude: number };
export type VoteState = 'own' | 'upvote' | 'downvote' | 'available';
export type ReportVoteResult = {
  status?: string;
  upvotes?: string[];
  downvotes?: string[];
};

export type NearbyIncident = Coordinates & {
  reportId: string;
  title: string;
  category: string;
  distanceKm: number;
  createdAt: string;
  status?: string;
  priority?: string;
  description?: string;
  upvotesCount?: number;
  downvotesCount?: number;
  voteState?: VoteState;
};

type Page<T> = {
  data: T[];
  pagination: { total: number; hasNextPage: boolean };
};

type Success<T> = { success: true; data: T };

export function mapLoadError(error: unknown) {
  if (isAxiosError(error)) {
    if (error.response?.status === 401 || error.response?.status === 403)
      return 'No se pudo validar tu sesión. Inicia sesión de nuevo.';
    if (!error.response) return 'No se pudo conectar con la API de reportes.';
    return 'La API de reportes no está disponible en este momento.';
  }
  if (error instanceof Error && error.message.includes('EXPO_PUBLIC_API_URL'))
    return 'La dirección de la API móvil no está configurada correctamente.';
  return 'No se pudieron cargar los reportes del mapa.';
}

export const nearbyRadiusKm = 5;
export const markerLimit = 100;

type CityMarker = Partial<Coordinates> & {
  id?: string;
  reportId?: string;
  lat?: number;
  lng?: number;
  title?: string;
  category?: string;
  createdAt?: string;
  created_at?: string;
  status?: string;
  priority?: string;
  description?: string;
  upvotesCount?: number;
  downvotesCount?: number;
  voteState?: VoteState;
};

export function distanceKm(a: Coordinates, b: Coordinates) {
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const lat = radians(b.latitude - a.latitude);
  const lon = radians(b.longitude - a.longitude);
  const value =
    Math.sin(lat / 2) ** 2 +
    Math.cos(radians(a.latitude)) *
      Math.cos(radians(b.latitude)) *
      Math.sin(lon / 2) ** 2;
  return (
    6371 * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(Math.max(0, 1 - value)))
  );
}

// The web map uses this same city-wide endpoint. Keep only fields needed by the map.
export async function getCityIncidents(
  center: Coordinates,
  signal: AbortSignal
): Promise<NearbyIncident[]> {
  const response = await api.get<
    Success<CityMarker[] | { markers: CityMarker[] }>
  >('/location/markers', {
    signal,
  });
  const unique = new Map<string, NearbyIncident>();
  const payload = response.data.data;
  const markers = Array.isArray(payload) ? payload : payload.markers;
  for (const marker of markers) {
    const id = marker.id || marker.reportId;
    const latitude = marker.latitude ?? marker.lat;
    const longitude = marker.longitude ?? marker.lng;
    if (
      !id ||
      latitude === undefined ||
      longitude === undefined ||
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      Math.abs(latitude) > 90 ||
      Math.abs(longitude) > 180
    )
      continue;
    unique.set(id, {
      reportId: id,
      title: marker.title || marker.category || 'Incidente',
      category: marker.category || 'otros',
      latitude,
      longitude,
      createdAt: marker.createdAt || marker.created_at || '',
      status: marker.status,
      priority: marker.priority,
      description: marker.description,
      upvotesCount: marker.upvotesCount ?? 0,
      downvotesCount: marker.downvotesCount ?? 0,
      voteState: marker.voteState,
      distanceKm: distanceKm(center, { latitude, longitude }),
    });
  }
  return [...unique.values()];
}

export function countCityToday(incidents: NearbyIncident[], now = new Date()) {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return incidents.filter(({ createdAt }) => {
    const date = new Date(createdAt);
    return date >= start && date < end;
  }).length;
}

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
