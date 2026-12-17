import { useEffect, useRef } from 'react';
import { useHaloStyles, type ThemeColors, type ThemeUI } from '../theme';
import { StyleSheet, Text, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import {
  DEFAULT_CITY_COORDINATES,
  type Coordinates,
} from '../hooks/useUserLocation';

type Props = {
  value?: Coordinates;
  disabled: boolean;
  onChange: (position: Coordinates) => void;
};

function region(position: Coordinates) {
  return { ...position, latitudeDelta: 0.012, longitudeDelta: 0.012 };
}

export function LocationPicker({ value, disabled, onChange }: Props) {
  const { styles, colors } = useHaloStyles(makeStyles);

  const map = useRef<MapView>(null);
  const latitude = value?.latitude;
  const longitude = value?.longitude;

  useEffect(() => {
    if (latitude !== undefined && longitude !== undefined) {
      map.current?.animateToRegion(region({ latitude, longitude }), 250);
    }
  }, [latitude, longitude]);

  return (
    <View style={styles.container}>
      <Text style={styles.hint}>
        Toca el mapa para colocar el pin. Arrástralo para ajustar la ubicación.
      </Text>
      <MapView
        ref={map}
        userInterfaceStyle="light"
        accessibilityLabel="Mapa de ubicación del incidente"
        initialRegion={region(value ?? DEFAULT_CITY_COORDINATES)}
        style={styles.map}
        scrollEnabled={!disabled}
        zoomEnabled={!disabled}
        onPress={({ nativeEvent }) => {
          if (!disabled) onChange(nativeEvent.coordinate);
        }}
      >
        {value && (
          <Marker
            title="Ubicación del incidente"
            coordinate={value}
            pinColor={colors.danger}
            draggable={!disabled}
            onDragEnd={({ nativeEvent }) => {
              if (!disabled) onChange(nativeEvent.coordinate);
            }}
          />
        )}
      </MapView>
    </View>
  );
}

function makeStyles(colors: ThemeColors, _ui: ThemeUI) {
  return StyleSheet.create({
    container: { gap: 6 },
    hint: { color: colors.secondary },
    map: { height: 210, borderRadius: 8 },
  });
}
