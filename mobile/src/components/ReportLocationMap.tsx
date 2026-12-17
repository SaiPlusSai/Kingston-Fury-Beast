import React from 'react';
import { StyleSheet, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';

export function ReportLocationMap({
  latitude,
  longitude,
}: {
  latitude: number;
  longitude: number;
}) {
  return (
    <View style={styles.frame}>
      <MapView
        style={StyleSheet.absoluteFill}
        userInterfaceStyle="light"
        initialRegion={{
          latitude,
          longitude,
          latitudeDelta: 0.012,
          longitudeDelta: 0.012,
        }}
        scrollEnabled={false}
        zoomEnabled={false}
        rotateEnabled={false}
        accessibilityLabel="Ubicación del reporte"
      >
        <Marker coordinate={{ latitude, longitude }} pinColor="#367458" />
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { height: 160, borderRadius: 10, overflow: 'hidden' },
});
