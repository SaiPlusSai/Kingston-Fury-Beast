import { useEffect, useState } from 'react';
import * as Location from 'expo-location';
import type { Coordinates } from '../api/dashboard';

// Same civic center used by the HALO web map.
export const cityCenter: Coordinates = {
  latitude: -16.498,
  longitude: -68.135,
};

export type UserLocation =
  | { state: 'loading' | 'denied' | 'unavailable'; center: Coordinates }
  | { state: 'located'; center: Coordinates; accuracy: number | null };

export function useUserLocation() {
  const [attempt, setAttempt] = useState(0);
  const [location, setLocation] = useState<UserLocation>({
    state: 'loading',
    center: cityCenter,
  });

  useEffect(() => {
    let current = true;
    let timeout: ReturnType<typeof setTimeout> | undefined;

    async function locate() {
      try {
        const permission = await Location.requestForegroundPermissionsAsync();
        if (!current) return;
        if (!permission.granted) {
          setLocation({ state: 'denied', center: cityCenter });
          return;
        }
        const position = await Promise.race([
          Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.High,
          }),
          new Promise<never>((_, reject) => {
            timeout = setTimeout(() => reject(new Error('GPS timeout')), 8000);
          }),
        ]);
        const { latitude, longitude, accuracy } = position.coords;
        if (current)
          setLocation({
            state: 'located',
            center: { latitude, longitude },
            accuracy,
          });
      } catch {
        if (current) setLocation({ state: 'unavailable', center: cityCenter });
      } finally {
        clearTimeout(timeout);
      }
    }

    void locate();
    return () => {
      current = false;
      clearTimeout(timeout);
    };
  }, [attempt]);

  function retryLocation() {
    setLocation({ state: 'loading', center: cityCenter });
    setAttempt((value) => value + 1);
  }

  return { location, retryLocation };
}
