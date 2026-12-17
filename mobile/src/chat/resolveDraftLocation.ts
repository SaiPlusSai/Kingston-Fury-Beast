import * as Location from 'expo-location';
import { Platform } from 'react-native';
import { api, type ApiResponse } from '../api/client';
import type { Coordinates } from '../api/dashboard';

export type PlaceCandidate = Coordinates & { label: string };

export function isInLaPaz(point: Coordinates) {
  return (
    Number.isFinite(point.latitude) &&
    Number.isFinite(point.longitude) &&
    point.longitude >= -68.22 &&
    point.longitude <= -68.04 &&
    point.latitude >= -16.61 &&
    point.latitude <= -16.4
  );
}

// Try the complete reference first, then its landmark and street separately.
export async function searchDraftPlaces(
  address: string
): Promise<PlaceCandidate[]> {
  const full = address.trim().slice(0, 180);
  if (full.length < 2) return [];
  const parts = full.split(
    /\s+(?:cerca de(?:l)?|junto a(?:l)?|al lado de(?:l)?|a la altura de(?:l)?)\s+/i
  );
  const queries = [
    ...new Set([
      full,
      ...parts.slice(1),
      ...(parts.length > 1 ? parts.slice(0, 1) : []),
    ]),
  ];
  const matches = await Promise.all(
    queries.map(async (q) => {
      try {
        const { data } = await api.get<ApiResponse<PlaceCandidate[]>>(
          '/location/search',
          {
            params: { q, area: 'la-paz' },
            timeout: 7000,
          }
        );
        return (Array.isArray(data.data) ? data.data : []).filter(
          (place) => typeof place.label === 'string' && isInLaPaz(place)
        );
      } catch {
        return [];
      }
    })
  );
  const unique = new Map<string, PlaceCandidate>();
  for (const place of matches.flat()) {
    const key = place.latitude.toFixed(5) + ',' + place.longitude.toFixed(5);
    if (!unique.has(key)) unique.set(key, place);
  }
  if (unique.size) return [...unique.values()].slice(0, 8);
  // The device geocoder is a fallback when the AWS index is unavailable.
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    if (Platform.OS === 'android') {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) return [];
    }
    const results = await Promise.race([
      Location.geocodeAsync(full + ', La Paz, Bolivia'),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('timeout')), 10000);
      }),
    ]);
    return results.filter(isInLaPaz).map((point) => ({
      latitude: point.latitude,
      longitude: point.longitude,
      label: full,
    }));
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

export async function resolveDraftLocation(
  address: string
): Promise<Coordinates | null> {
  const [place] = await searchDraftPlaces(address);
  return place
    ? { latitude: place.latitude, longitude: place.longitude }
    : null;
}
