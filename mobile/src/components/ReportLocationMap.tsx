import { StyleSheet, View } from 'react-native';
import HaloMap from './maps/HaloMap';

export function ReportLocationMap({
  latitude,
  longitude,
}: {
  latitude: number;
  longitude: number;
}) {
  return (
    <View style={styles.frame}>
      <HaloMap
        dom={{ scrollEnabled: false }}
        label="Ubicación del reporte"
        mode="preview"
        center={{ latitude, longitude }}
        pin={{ latitude, longitude, color: '#367458' }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { height: 160, borderRadius: 10, overflow: 'hidden' },
});
