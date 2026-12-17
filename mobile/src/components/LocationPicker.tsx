import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useUserLocation, type Coordinates } from '../hooks/useUserLocation';
import { useHaloTheme } from '../theme';
import { IncidentLocationMap } from './IncidentLocationMap';

type Props = {
  value?: Coordinates;
  disabled: boolean;
  onChange: (position: Coordinates) => void;
};

export function LocationPicker({ value, disabled, onChange }: Props) {
  const { colors } = useHaloTheme();
  const { locate } = useUserLocation({ automatic: false });
  const [open, setOpen] = useState(false);

  return (
    <View style={styles.container}>
      {value && (
        <IncidentLocationMap
          key={`${value.latitude}:${value.longitude}`}
          mode="preview"
          value={value}
        />
      )}
      <Pressable
        accessibilityRole="button"
        disabled={disabled}
        onPress={() => setOpen(true)}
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
            <IncidentLocationMap
              value={value}
              locate={locate}
              onClose={() => setOpen(false)}
              onConfirm={(point) => {
                onChange(point);
                setOpen(false);
              }}
            />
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
  modal: { flex: 1 },
});
