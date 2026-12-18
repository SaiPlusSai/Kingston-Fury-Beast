import React, { useCallback, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  DEFAULT_CITY_COORDINATES,
  useUserLocation,
  type Coordinates,
} from '../hooks/useUserLocation';
import { useHaloTheme } from '../theme';
import HaloMap from './maps/HaloMap';

type Props = {
  value?: Coordinates;
  disabled: boolean;
  onChange: (position: Coordinates) => void;
};

export function LocationPicker({ value, disabled, onChange }: Props) {
  const { colors } = useHaloTheme();
  const { locate } = useUserLocation({ automatic: false });
  const [open, setOpen] = useState(false);
  const [pin, setPin] = useState<Coordinates>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const select = useCallback(async (point: Coordinates) => {
    if (
      Number.isFinite(point.latitude) &&
      Number.isFinite(point.longitude) &&
      Math.abs(point.latitude) <= 90 &&
      Math.abs(point.longitude) <= 180
    ) {
      setPin(point);
      setMessage('');
    }
  }, []);

  function openPicker() {
    setPin(value);
    setMessage('');
    setOpen(true);
  }
  async function locateDevice() {
    setBusy(true);
    try {
      const point = await locate();
      if (point) await select(point);
      else setMessage('GPS no disponible. Toca el mapa para elegir el punto.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <View style={styles.container}>
      {value && (
        <View style={styles.preview}>
          <HaloMap
            dom={{ scrollEnabled: false }}
            label="Ubicación del reporte"
            mode="preview"
            center={value}
            pin={{ ...value, color: colors.danger }}
          />
        </View>
      )}
      <Pressable
        accessibilityRole="button"
        disabled={disabled}
        onPress={openPicker}
        style={[
          styles.button,
          { borderColor: colors.controlBorder, opacity: disabled ? 0.5 : 1 },
        ]}
      >
        <Text style={{ color: colors.forestDeep, fontWeight: '700' }}>
          {value
            ? 'Ajustar ubicación en el mapa'
            : 'Elegir ubicación en el mapa'}
        </Text>
      </Pressable>
      <Modal
        visible={open && !disabled}
        animationType="slide"
        onRequestClose={() => setOpen(false)}
      >
        <SafeAreaView
          style={[styles.modal, { backgroundColor: colors.background }]}
        >
          {open && !disabled && (
            <>
              <Text
                accessibilityRole="header"
                style={{ color: colors.text, fontSize: 22, fontWeight: '700' }}
              >
                Ubicar el incidente
              </Text>
              <Text style={{ color: colors.secondary }}>
                Toca el mapa o arrastra el pin para ajustar el punto.
              </Text>
              <View style={styles.map}>
                <HaloMap
                  dom={{ scrollEnabled: false }}
                  label="Mapa de ubicación del incidente"
                  mode="picker"
                  center={pin ?? DEFAULT_CITY_COORDINATES}
                  pin={pin && { ...pin, color: colors.danger }}
                  editable
                  onSelect={select}
                />
              </View>
              {!!message && (
                <Text
                  accessibilityLiveRegion="polite"
                  style={{ color: colors.secondary }}
                >
                  {message}
                </Text>
              )}
              <Pressable
                accessibilityRole="button"
                disabled={busy}
                onPress={() => void locateDevice()}
                style={[styles.button, { borderColor: colors.controlBorder }]}
              >
                <Text style={{ color: colors.forestDeep }}>
                  Ver mi ubicación
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={!pin || busy}
                onPress={() => {
                  if (pin) {
                    onChange(pin);
                    setOpen(false);
                  }
                }}
                style={[
                  styles.button,
                  {
                    borderColor: colors.controlBorder,
                    opacity: pin && !busy ? 1 : 0.5,
                  },
                ]}
              >
                <Text style={{ color: colors.forestDeep, fontWeight: '700' }}>
                  Confirmar punto
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => setOpen(false)}
                style={styles.button}
              >
                <Text style={{ color: colors.secondary }}>Cancelar</Text>
              </Pressable>
            </>
          )}
        </SafeAreaView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 8 },
  button: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  modal: { flex: 1, padding: 16, gap: 12 },
  map: { flex: 1, minHeight: 180, borderRadius: 12, overflow: 'hidden' },
  preview: { height: 210, borderRadius: 12, overflow: 'hidden' },
});
