import { useCallback, useRef, useState } from 'react';
import * as Location from 'expo-location';

export const DEFAULT_CITY_COORDINATES = {
  latitude: -16.4955,
  longitude: -68.1336,
};
export type Coordinates = typeof DEFAULT_CITY_COORDINATES;

export function useUserLocation() {
  const [position, setPosition] = useState<Coordinates>(
    DEFAULT_CITY_COORDINATES
  );
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const pending = useRef(false);

  const locate = useCallback(async (): Promise<Coordinates | null> => {
    if (pending.current) return null;
    pending.current = true;
    setLoading(true);
    setError('');
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        setError(
          'Permiso de ubicación denegado. Puedes ingresar las coordenadas manualmente.'
        );
        return null;
      }
      if (!(await Location.hasServicesEnabledAsync())) {
        setError(
          'Activa la ubicación del dispositivo o ingresa las coordenadas manualmente.'
        );
        return null;
      }
      const {
        coords: { latitude, longitude },
      } = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      const coordinates = { latitude, longitude };
      setPosition(coordinates);
      return coordinates;
    } catch {
      setError(
        'No se pudo obtener la ubicación. Intenta de nuevo o ingresa las coordenadas.'
      );
      return null;
    } finally {
      pending.current = false;
      setLoading(false);
    }
  }, []);
  return { position, error, loading, locate };
}
