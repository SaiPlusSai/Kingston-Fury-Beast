import { useCallback } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useHaloStyles, type ThemeColors } from '../theme';
import {
  DEFAULT_CITY_COORDINATES,
  type Coordinates,
} from '../hooks/useUserLocation';
import HaloMap from './maps/HaloMap';

type Props = {
  value?: Coordinates;
  disabled: boolean;
  onChange: (position: Coordinates) => void;
};

export function LocationPicker({ value, disabled, onChange }: Props) {
  const { styles, colors } = useHaloStyles(makeStyles);
  const onSelect = useCallback(
    async (position: Coordinates) => {
      if (!disabled) onChange(position);
    },
    [disabled, onChange]
  );

  return (
    <View style={styles.container}>
      <Text style={styles.hint}>
        Toca el mapa para colocar el pin. Arrástralo para ajustar la ubicación.
      </Text>
      <View style={styles.map}>
        <HaloMap
          dom={{ scrollEnabled: false, nestedScrollEnabled: !disabled }}
          label="Mapa de ubicación del incidente"
          mode="picker"
          center={value ?? DEFAULT_CITY_COORDINATES}
          pin={value && { ...value, color: colors.danger }}
          editable={!disabled}
          onSelect={onSelect}
        />
      </View>
    </View>
  );
}

function makeStyles(colors: ThemeColors) {
  return StyleSheet.create({
    container: { gap: 6 },
    hint: { color: colors.secondary },
    map: { height: 210, borderRadius: 8, overflow: 'hidden' },
  });
}
