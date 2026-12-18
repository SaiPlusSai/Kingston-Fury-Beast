import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import type { Coordinates } from '../api/dashboard';
import { DEFAULT_CITY_COORDINATES } from '../hooks/useUserLocation';
import { useHaloTheme } from '../theme';
import HaloMap from './maps/HaloMap';

type Props = {
  mode?: 'select' | 'preview';
  value?: Coordinates;
  reference?: Coordinates;
  locate?: () => Promise<Coordinates | null>;
  onConfirm?: (point: Coordinates) => void;
  onClose?: () => void;
};

const noLocation = async () => null;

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
  const preview = mode === 'preview';
  const [center, setCenter] = useState(
    value ?? reference ?? DEFAULT_CITY_COORDINATES
  );
  const [pin, setPin] = useState<Coordinates | undefined>(value);
  const [gps, setGps] = useState<Coordinates>();
  const [zoom, setZoom] = useState(15);
  const [loading, setLoading] = useState(!preview);
  const [message, setMessage] = useState(
    'Toca el mapa para colocar el pin del incidente.'
  );
  const interacted = useRef(false);
  const mounted = useRef(false);

  const select = useCallback(
    async (point: Coordinates) => {
      if (!preview && isValidMapPoint(point)) {
        interacted.current = true;
        setPin(point);
      }
    },
    [preview]
  );

  const loadGps = useCallback(
    async (centerRequested = false) => {
      try {
        const position = await locate();
        if (!mounted.current) return;
        if (position && isValidMapPoint(position)) {
          setGps(position);
          if (centerRequested || (!interacted.current && !value && !reference))
            setCenter(position);
          setMessage('Toca el mapa para elegir el lugar del incidente.');
        } else {
          setMessage('GPS no disponible. Puedes elegir el punto en el mapa.');
        }
      } catch {
        if (mounted.current)
          setMessage('GPS no disponible. Puedes elegir el punto en el mapa.');
      } finally {
        if (mounted.current) setLoading(false);
      }
    },
    [locate, value, reference]
  );

  useEffect(() => {
    mounted.current = true;
    // GPS is an external asynchronous request.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!preview) void loadGps();
    return () => {
      mounted.current = false;
    };
  }, [loadGps, preview]);

  function changeZoom(delta: number) {
    interacted.current = true;
    setZoom((current) => Math.max(3, Math.min(20, current + delta)));
  }

  return (
    <View style={[styles.container, preview && styles.preview]}>
      {!preview && (
        <>
          <Text
            accessibilityRole="header"
            style={[styles.title, { color: colors.text }]}
          >
            Ubicar el incidente
          </Text>
          <Text
            accessibilityLiveRegion="polite"
            style={{ color: colors.secondary }}
          >
            {loading ? 'Obteniendo tu ubicación…' : message}
          </Text>
        </>
      )}
      <View
        style={[
          styles.map,
          {
            height: preview ? 210 : Math.min(380, Math.max(200, height * 0.46)),
          },
        ]}
      >
        <HaloMap
          dom={{ scrollEnabled: false }}
          label={
            preview
              ? 'Ubicación del reporte'
              : 'Minimapa para colocar el pin del incidente'
          }
          mode={preview ? 'preview' : 'picker'}
          center={center}
          viewZoom={zoom}
          pin={pin && { ...pin, color: colors.danger }}
          editable={!preview}
          onSelect={select}
        />
      </View>
      <View style={styles.actions}>
        <MapAction label="Acercar mapa" onPress={() => changeZoom(1)} />
        <MapAction label="Alejar mapa" onPress={() => changeZoom(-1)} />
        {!preview && (
          <>
            <MapAction
              label="Ver mi ubicación"
              disabled={loading}
              onPress={() => {
                interacted.current = true;
                if (gps) setCenter(gps);
                else {
                  setLoading(true);
                  void loadGps(true);
                }
              }}
            />
            {reference && (
              <MapAction
                label="Ver referencia"
                onPress={() => {
                  interacted.current = true;
                  setCenter(reference);
                }}
              />
            )}
            {gps && (
              <MapAction
                label="Poner pin en mi GPS"
                onPress={() => {
                  interacted.current = true;
                  setPin(gps);
                  setCenter(gps);
                }}
              />
            )}
          </>
        )}
      </View>
      {!preview && (
        <>
          <Text style={{ color: colors.secondary }}>
            {pin
              ? 'Pin elegido · ' +
                pin.latitude.toFixed(6) +
                ', ' +
                pin.longitude.toFixed(6)
              : 'Aún no has colocado un pin.'}
          </Text>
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
        </>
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
  map: { width: '100%', borderRadius: 14, overflow: 'hidden' },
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
