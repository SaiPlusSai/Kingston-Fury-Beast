import React, { useMemo, useRef, useState } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import MapView, { Circle, Marker, type Region } from 'react-native-maps';
import type { NearbyIncident } from '../../api/dashboard';
import type { UserLocation } from '../../hooks/useUserLocation';
import { categoryFor, formatDistance } from './incidentPresentation';

type Props = {
  location: UserLocation;
  incidents: NearbyIncident[];
  onCreate: () => void;
};

const initialDelta = 0.11;

export function InteractiveMap({ location, incidents, onCreate }: Props) {
  const map = useRef<MapView>(null);
  const [delta, setDelta] = useState(initialDelta);
  const groups = useMemo(() => {
    const grid = Math.max(delta / 13, 0.00015);
    const bins = new Map<string, NearbyIncident[]>();
    for (const item of incidents) {
      const key =
        delta <= 0.004
          ? item.reportId
          : `${item.category}/${Math.floor(item.latitude / grid)}/${Math.floor(item.longitude / grid)}`;
      const group = bins.get(key) ?? [];
      group.push(item);
      bins.set(key, group);
    }
    return [...bins.entries()];
  }, [incidents, delta]);

  function zoom(region: Region) {
    setDelta(region.latitudeDelta);
  }

  return (
    <View style={styles.frame}>
      <MapView
        ref={map}
        style={StyleSheet.absoluteFill}
        initialRegion={{
          ...location.center,
          latitudeDelta: initialDelta,
          longitudeDelta: initialDelta,
        }}
        showsUserLocation={location.state === 'located'}
        showsMyLocationButton={false}
        onRegionChangeComplete={zoom}
        accessibilityLabel="Mapa de incidentes"
      >
        {location.state === 'located' && !!location.accuracy && (
          <Circle
            center={location.center}
            radius={location.accuracy}
            fillColor="#2563EB22"
            strokeColor="#2563EB66"
          />
        )}
        {groups.map(([key, group]) => {
          const first = group[0];
          const { label, color } = categoryFor(first.category);
          const center = {
            latitude: first.latitude,
            longitude: first.longitude,
          };
          if (group.length === 1) {
            return (
              <Marker
                key={key}
                coordinate={center}
                pinColor={color}
                title={first.title}
                description={`${label} · ${formatDistance(first.distanceKm)}`}
              />
            );
          }
          return (
            <Marker
              key={key}
              coordinate={center}
              tracksViewChanges={false}
              accessibilityLabel={`${group.length} incidentes: ${label}`}
              onPress={() =>
                map.current?.animateToRegion(
                  {
                    ...center,
                    latitudeDelta: delta / 3,
                    longitudeDelta: delta / 3,
                  },
                  260
                )
              }
            >
              <View style={[styles.cluster, { backgroundColor: color }]}>
                <Text style={styles.clusterText}>{group.length}</Text>
              </View>
            </Marker>
          );
        })}
      </MapView>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Nuevo reporte"
        onPress={onCreate}
        style={styles.report}
      >
        <Ionicons name="add" color="#FFFFFF" size={23} />
        <Text style={styles.reportText}>Reportar</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    height: 320,
    backgroundColor: '#DCE9EF',
    borderRadius: 22,
    overflow: 'hidden',
  },
  report: {
    position: 'absolute',
    bottom: 25,
    right: 12,
    minHeight: 48,
    borderRadius: 28,
    backgroundColor: '#1745A5',
    paddingHorizontal: 14,
    flexDirection: 'row',
    gap: 4,
    alignItems: 'center',
  },
  reportText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  cluster: {
    borderRadius: 18,
    padding: 6,
    minWidth: 31,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  clusterText: { color: '#FFFFFF', fontWeight: '800', fontSize: 12 },
});
