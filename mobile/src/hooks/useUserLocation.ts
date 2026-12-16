import { useCallback, useEffect, useRef, useState } from 'react';
import * as Location from 'expo-location';
import type { Coordinates } from '../api/dashboard';
export type { Coordinates } from '../api/dashboard';

// Same civic center used by the HALO web map.
export const cityCenter: Coordinates = {
  latitude: -16.498,
  longitude: -68.135,
};
export const DEFAULT_CITY_COORDINATES = cityCenter;

export type UserLocation =
  | { state: 'loading' | 'denied' | 'unavailable'; center: Coordinates }
  | { state: 'located'; center: Coordinates; accuracy: number | null };

export function useUserLocation({ automatic = true } = {}) {
  const [requested, setRequested] = useState(automatic);
  const mounted = useRef(false);
  const pending = useRef<Promise<Coordinates | null> | null>(null);
  const [location, setLocation] = useState<UserLocation>({
    state: 'loading',
    center: cityCenter,
  });

  const locate = useCallback(() => {
    if (pending.current) return pending.current;
    const request = (async () => {
      let timeout: ReturnType<typeof setTimeout> | undefined;
      try {
        setRequested(true);
        setLocation({ state: 'loading', center: cityCenter });
        const permission = await Location.requestForegroundPermissionsAsync();
        if (!mounted.current) return null;
        if (!permission.granted) {
          setLocation({ state: 'denied', center: cityCenter });
          return null;
        }
        if (!(await Location.hasServicesEnabledAsync())) {
          if (mounted.current)
            setLocation({ state: 'unavailable', center: cityCenter });
          return null;
        }
        if (!mounted.current) return null;
        const position = await Promise.race([
          Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.High,
          }),
          new Promise<never>((_, reject) => {
            timeout = setTimeout(() => reject(new Error('GPS timeout')), 8000);
          }),
        ]);
        const { latitude, longitude, accuracy } = position.coords;
        const center = { latitude, longitude };
        if (mounted.current)
          setLocation({ state: 'located', center, accuracy });
        return center;
      } catch {
        if (mounted.current)
          setLocation({ state: 'unavailable', center: cityCenter });
        return null;
      } finally {
        clearTimeout(timeout);
      }
    })().finally(() => {
      pending.current = null;
    });
    pending.current = request;
    return request;
  }, []);

  useEffect(() => {
    mounted.current = true;
    if (automatic) void locate();
    return () => {
      mounted.current = false;
    };
  }, [automatic, locate]);

  return {
    location,
    retryLocation: () => {
      void locate();
    },
    position: location.center,
    locate,
    loading: requested && location.state === 'loading',
    error:
      location.state === 'denied'
        ? 'Permiso de ubicación denegado. Puedes ingresar las coordenadas manualmente.'
        : location.state === 'unavailable'
          ? 'No se pudo obtener la ubicación. Intenta de nuevo o ingresa las coordenadas.'
          : '',
  };
}
