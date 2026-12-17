import * as Location from 'expo-location';
import { Platform } from 'react-native';
import { api, type ApiResponse } from '../api/client';
import type { Coordinates } from '../api/dashboard';
import { laPazLandmarks } from './laPazLandmarks';

export type PlaceCandidate = Coordinates & { label: string };

const placeWords = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .map((word) => (word === 'av' || word === 'avda' ? 'avenida' : word))
    .filter(
      (word) =>
        ![
          'la',
          'el',
          'de',
          'del',
          'en',
          'cerca',
          'junto',
          'al',
          'lado',
          'altura',
          'bolivia',
          'paz',
        ].includes(word)
    );

export function matchesPlaceReference(reference: string, label: string) {
  const words = placeWords(reference);
  const result = new Set(placeWords(label));
  const types = new Set([
    'plaza',
    'avenida',
    'calle',
    'zona',
    'ruta',
    'esquina',
  ]);
  return (
    words.some((word) => !types.has(word)) &&
    words.every((word) => result.has(word))
  );
}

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
  const words = placeWords(full).join(' ');
  const landmark = laPazLandmarks.find((item) =>
    item.names.some((name) => placeWords(name).join(' ') === words)
  );
  if (landmark) {
    return [
      {
        label: landmark.label,
        latitude: landmark.latitude,
        longitude: landmark.longitude,
      },
    ];
  }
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
          (place) =>
            typeof place.label === 'string' &&
            isInLaPaz(place) &&
            matchesPlaceReference(q, place.label)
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
    const verified = await Promise.all(
      results.filter(isInLaPaz).map(async (point) => {
        const [place] = await Location.reverseGeocodeAsync(point);
        const label = [place?.name, place?.street, place?.district, place?.city]
          .filter(Boolean)
          .join(', ');
        return matchesPlaceReference(full, label)
          ? { latitude: point.latitude, longitude: point.longitude, label }
          : null;
      })
    );
    return verified.filter((place): place is PlaceCandidate => place !== null);
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

export async function resolveDraftLocation(
  address: string
): Promise<Coordinates | null> {
  const places = (await searchDraftPlaces(address)).filter((place) =>
    matchesPlaceReference(address, place.label)
  );
  const place = places.length === 1 ? places[0] : undefined;
  return place
    ? { latitude: place.latitude, longitude: place.longitude }
    : null;
}
