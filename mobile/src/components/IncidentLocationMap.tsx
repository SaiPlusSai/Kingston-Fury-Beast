import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import type { Coordinates } from '../api/dashboard';
import { DEFAULT_CITY_COORDINATES } from '../hooks/useUserLocation';
import { useHaloTheme } from '../theme';

type Props = {
  mode?: 'select' | 'preview';
  value?: Coordinates;
  reference?: Coordinates;
  locate?: () => Promise<Coordinates | null>;
  onConfirm?: (point: Coordinates) => void;
  onClose?: () => void;
};

const noLocation = async () => null;

function region(point: Coordinates) {
  return { ...point, latitudeDelta: 0.003, longitudeDelta: 0.003 };
}

export function isValidMapPoint(point: Coordinates) {
  return (
    Number.isFinite(point.latitude) &&
    Number.isFinite(point.longitude) &&
    Math.abs(point.latitude) <= 90 &&
    Math.abs(point.longitude) <= 180
  );
}

export function IncidentLocationMap({
  mode = 'select',
  value,
  reference,
  locate = noLocation,
  onConfirm,
  onClose,
}: Props) {
  const { colors } = useHaloTheme();
  const { height } = useWindowDimensions();
  const map = useRef<MapView>(null);
  const ready = useRef(false);
  const interacted = useRef(false);
  const pendingCenter = useRef<Coordinates>(
    value ?? reference ?? DEFAULT_CITY_COORDINATES
  );
  const [initialRegion] = useState(() =>
    region(value ?? reference ?? DEFAULT_CITY_COORDINATES)
  );
  const visibleRegion = useRef(initialRegion);
  const mounted = useRef(false);
  const [pin, setPin] = useState<Coordinates | undefined>(value);
  const [gps, setGps] = useState<Coordinates>();
  const preview = mode === 'preview';
  const [loading, setLoading] = useState(!preview);
  const [message, setMessage] = useState(
    'Toca el mapa para colocar el pin del incidente.'
  );

  const centerOn = useCallback((point: Coordinates) => {
    pendingCenter.current = point;
    visibleRegion.current = region(point);
    if (ready.current) map.current?.animateToRegion(region(point), 350);
  }, []);

  function zoom(factor: number) {
    interacted.current = true;
    const current = visibleRegion.current;
    const next = {
      ...current,
      latitudeDelta: Math.max(
        0.00015,
        Math.min(0.05, current.latitudeDelta * factor)
      ),
      longitudeDelta: Math.max(
        0.00015,
        Math.min(0.05, current.longitudeDelta * factor)
      ),
    };
    visibleRegion.current = next;
    map.current?.animateToRegion(next, 250);
  }

  const loadGps = useCallback(
    async (centerRequested = false) => {
      const position = await locate();
      if (!mounted.current) return;
      setLoading(false);
      if (position && isValidMapPoint(position)) {
        setGps(position);
        if (centerRequested || (!interacted.current && !value))
          centerOn(position);
        setMessage(
          'Tu ubicación aparece en azul. Toca el lugar del incidente para colocar el pin.'
        );
      } else {
        setMessage(
          'GPS no disponible. Puedes mover el mapa o usar la referencia.'
        );
      }
    },
    [locate, centerOn, value]
  );

  useEffect(() => {
    mounted.current = true;
    // Request the device location when the map opens.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!preview) void loadGps();
    return () => {
      mounted.current = false;
    };
  }, [loadGps, preview]);

  return (
    <View style={[styles.container, preview && styles.preview]}>
      {!preview && (
        <Text
          accessibilityRole="header"
          style={[styles.title, { color: colors.text }]}
        >
          Ubicar el incidente
        </Text>
      )}
      {!preview && (
        <Text
          accessibilityLiveRegion="polite"
          style={{ color: colors.secondary }}
        >
          {loading ? 'Obteniendo tu ubicación…' : message}
        </Text>
      )}
      <MapView
        ref={map}
        userInterfaceStyle="light"
        accessibilityLabel={
          preview
            ? 'Ubicación del reporte'
            : 'Minimapa para colocar el pin del incidente'
        }
        initialRegion={initialRegion}
        style={[
          styles.map,
          {
            height: preview ? 210 : Math.min(380, Math.max(200, height * 0.46)),
          },
        ]}
        showsUserLocation={!!gps}
        onMapReady={() => {
          ready.current = true;
          map.current?.animateToRegion(region(pendingCenter.current), 0);
        }}
        onPanDrag={() => {
          interacted.current = true;
        }}
        onRegionChangeComplete={(next) => {
          visibleRegion.current = next;
        }}
        onPress={
          preview
            ? undefined
            : ({ nativeEvent }) => {
                if (!isValidMapPoint(nativeEvent.coordinate)) return;
                interacted.current = true;
                setPin(nativeEvent.coordinate);
              }
        }
      >
        {pin && (
          <Marker
            title="Incidente"
            coordinate={pin}
            draggable={!preview}
            onDragEnd={
              preview
                ? undefined
                : ({ nativeEvent }) => {
                    if (isValidMapPoint(nativeEvent.coordinate)) {
                      interacted.current = true;
                      setPin(nativeEvent.coordinate);
                    }
                  }
            }
          />
        )}
      </MapView>
      <View style={styles.actions}>
        <MapAction label="Acercar mapa" onPress={() => zoom(0.5)} />
        <MapAction label="Alejar mapa" onPress={() => zoom(2)} />
        {!preview && (
          <MapAction
            label="Ver mi ubicación"
            disabled={loading}
            onPress={() => {
              interacted.current = true;
              if (gps) centerOn(gps);
              else {
                setLoading(true);
                void loadGps(true);
              }
            }}
          />
        )}
        {!preview && reference && (
          <MapAction
            label="Ver referencia"
            onPress={() => {
              interacted.current = true;
              centerOn(reference);
            }}
          />
        )}
        {!preview && gps && (
          <MapAction
            label="Poner pin en mi GPS"
            onPress={() => {
              interacted.current = true;
              setPin(gps);
              centerOn(gps);
            }}
          />
        )}
      </View>
      {!preview && (
        <Text style={{ color: colors.secondary }}>
          {pin
            ? 'Pin elegido · ' +
              pin.latitude.toFixed(6) +
              ', ' +
              pin.longitude.toFixed(6)
            : 'Aún no has colocado un pin.'}
        </Text>
      )}
      {!preview && (
        <View style={styles.actions}>
          <MapAction label="Cancelar" onPress={() => onClose?.()} />
          <MapAction
            label="Confirmar punto"
            disabled={!pin}
            primary
            onPress={() => {
              if (pin)
                onConfirm?.({
                  latitude: pin.latitude,
                  longitude: pin.longitude,
                });
            }}
          />
        </View>
      )}
    </View>
  );
}

function MapAction({
  label,
  onPress,
  disabled = false,
  primary = false,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  primary?: boolean;
}) {
  const { colors } = useHaloTheme();
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.action,
        {
          borderColor: colors.controlBorder,
          backgroundColor: primary ? colors.brandSurface : 'transparent',
          opacity: disabled ? 0.5 : 1,
        },
      ]}
    >
      <Text
        style={{
          color: primary ? colors.onForest : colors.forestDeep,
          fontWeight: '600',
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, gap: 10, padding: 12 },
  preview: { flex: 0, padding: 0, gap: 6 },
  title: { fontSize: 22, fontWeight: '700' },
  map: { width: '100%', borderRadius: 14 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  action: {
    minHeight: 44,
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
});
