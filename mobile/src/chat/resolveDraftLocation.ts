import * as Location from 'expo-location';
import { Platform } from 'react-native';
import type { Coordinates } from '../api/dashboard';

export async function resolveDraftLocation(
  address: string
): Promise<Coordinates | null> {
  if (!address.trim()) return null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    if (Platform.OS === 'android') {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) return null;
    }
    const results = await Promise.race([
      Location.geocodeAsync(address + ', La Paz, Bolivia'),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('timeout')), 10000);
      }),
    ]);
    const point = results[0];
    if (
      !point ||
      !Number.isFinite(point.latitude) ||
      !Number.isFinite(point.longitude) ||
      Math.abs(point.latitude) > 90 ||
      Math.abs(point.longitude) > 180
    )
      return null;
    return { latitude: point.latitude, longitude: point.longitude };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
