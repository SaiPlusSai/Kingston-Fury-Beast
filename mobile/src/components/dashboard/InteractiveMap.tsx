import React, { useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import MapView, { Circle, Marker, type Region } from 'react-native-maps';
import type { NearbyIncident } from '../../api/dashboard';
import type { UserLocation } from '../../hooks/useUserLocation';
import { useHaloStyles, type ThemeColors, type ThemeUI } from '../../theme';
import { categoryFor, formatDistance } from './incidentPresentation';

type Props = {
  location: UserLocation;
  incidents: NearbyIncident[];
  expanded?: boolean;
};

const initialDelta = 0.11;

export function InteractiveMap({
  location,
  incidents,
  expanded = false,
}: Props) {
  const { styles } = useHaloStyles(makeStyles);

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
    <View
      style={[
        styles.frame,
        expanded && { flex: 1, height: undefined, borderRadius: 0 },
      ]}
    >
      <MapView
        ref={map}
        userInterfaceStyle="light"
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
            fillColor="#4C9F7022"
            strokeColor="#4C9F7066"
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
                key={`incident:${first.reportId}`}
                coordinate={center}
                pinColor={color}
                title={first.title}
                description={`${label} Â· ${formatDistance(first.distanceKm)}`}
              />
            );
          }
          return (
            <Marker
              key={`cluster:${key}`}
              coordinate={center}
              pinColor={color}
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
    </View>
  );
}

function makeStyles(colors: ThemeColors, _ui: ThemeUI) {
  return StyleSheet.create({
    frame: {
      height: 320,
      backgroundColor: colors.inset,
      borderRadius: 15,
      overflow: 'hidden',
    },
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
}
