import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import MapView, { Circle, Marker, type Region } from 'react-native-maps';
import type { NearbyIncident } from '../../api/dashboard';
import type { UserLocation } from '../../hooks/useUserLocation';
import { useHaloStyles, type ThemeColors, type ThemeUI } from '../../theme';
import {
  categoryFor,
  formatDistance,
  isVerified,
} from './incidentPresentation';

type Props = {
  location: UserLocation;
  incidents: NearbyIncident[];
  expanded?: boolean;
  onSelect?: (incident: NearbyIncident) => void;
  onGroupSelect?: (incidents: NearbyIncident[]) => void;
};

const initialDelta = 0.11;
const icons: Record<string, React.ComponentProps<typeof Ionicons>['name']> = {
  incendio: 'flame-outline',
  inundacion: 'water-outline',
  delito: 'shield-outline',
  accidente: 'car-outline',
  bloqueo: 'warning-outline',
  infraestructura: 'construct-outline',
  otros: 'alert-circle-outline',
};

export function InteractiveMap({
  location,
  incidents,
  expanded = false,
  onSelect,
  onGroupSelect,
}: Props) {
  const { styles, colors } = useHaloStyles(makeStyles);

  const map = useRef<MapView>(null);
  const [delta, setDelta] = useState(initialDelta);
  const currentRegion = useRef<Region>({
    ...location.center,
    latitudeDelta: initialDelta,
    longitudeDelta: initialDelta,
  });
  const groups = useMemo(() => {
    const grid = Math.max(delta / 13, 0.00015);
    const bins = new Map<string, NearbyIncident[]>();
    for (const item of incidents) {
      const key = `${Math.floor(item.latitude / grid)}/${Math.floor(item.longitude / grid)}`;
      const group = bins.get(key) ?? [];
      group.push(item);
      bins.set(key, group);
    }
    return [...bins.entries()];
  }, [incidents, delta]);

  function zoom(region: Region) {
    currentRegion.current = region;
    setDelta(region.latitudeDelta);
  }
  function changeZoom(factor: number) {
    const current = currentRegion.current;
    const latitudeDelta = Math.max(
      0.002,
      Math.min(1, current.latitudeDelta * factor)
    );
    const longitudeDelta = Math.max(
      0.002,
      Math.min(1, current.longitudeDelta * factor)
    );
    map.current?.animateToRegion(
      { ...current, latitudeDelta, longitudeDelta },
      250
    );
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
              <IncidentMarker
                key={`incident:${first.reportId}:${isVerified(first)}`}
                incident={first}
                onSelect={onSelect}
                styles={styles}
              />
            );
          }
          const mixed = group.some((item) => item.category !== first.category);
          return (
            <GroupMarker
              key={`cluster:${key}:${group.length}:${mixed}`}
              coordinate={center}
              color={mixed ? '#475569' : color}
              label={
                mixed
                  ? `${group.length} incidentes`
                  : `${group.length} incidentes: ${label}`
              }
              count={group.length}
              styles={styles}
              onPress={() => {
                if (onGroupSelect) {
                  onGroupSelect(group);
                  return;
                }
                map.current?.animateToRegion(
                  {
                    ...center,
                    latitudeDelta: delta / 3,
                    longitudeDelta: delta / 3,
                  },
                  260
                );
              }}
            />
          );
        })}
      </MapView>
      {expanded && (
        <View style={styles.controls}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Acercar mapa"
            style={[
              styles.control,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
            onPress={() => changeZoom(0.5)}
          >
            <Ionicons name="add" size={23} color={colors.text} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Alejar mapa"
            style={[
              styles.control,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
            onPress={() => changeZoom(2)}
          >
            <Ionicons name="remove" size={23} color={colors.text} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Centrar ubicación"
            style={[
              styles.control,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
            onPress={() =>
              map.current?.animateToRegion(
                {
                  ...location.center,
                  latitudeDelta: initialDelta,
                  longitudeDelta: initialDelta,
                },
                300
              )
            }
          >
            <Ionicons name="locate-outline" size={23} color={colors.text} />
          </Pressable>
        </View>
      )}
    </View>
  );
}

function GroupMarker({
  coordinate,
  color,
  label,
  count,
  styles,
  onPress,
}: {
  coordinate: { latitude: number; longitude: number };
  color: string;
  label: string;
  count: number;
  styles: ReturnType<typeof makeStyles>;
  onPress: () => void;
}) {
  const [tracking, setTracking] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setTracking(false), 800);
    return () => clearTimeout(timer);
  }, []);
  return (
    <Marker
      coordinate={coordinate}
      pinColor={color}
      tracksViewChanges={tracking}
      accessibilityLabel={label}
      onPress={onPress}
    >
      <View style={[styles.cluster, { backgroundColor: color }]}>
        <Text style={styles.clusterText}>{count}</Text>
      </View>
    </Marker>
  );
}

function IncidentMarker({
  incident,
  onSelect,
  styles,
}: {
  incident: NearbyIncident;
  onSelect?: (incident: NearbyIncident) => void;
  styles: ReturnType<typeof makeStyles>;
}) {
  const [tracking, setTracking] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setTracking(false), 800);
    return () => clearTimeout(timer);
  }, []);
  const { label, color } = categoryFor(incident.category);
  return (
    <Marker
      coordinate={{
        latitude: incident.latitude,
        longitude: incident.longitude,
      }}
      pinColor={color}
      title={incident.title}
      description={`${label} · ${formatDistance(incident.distanceKm)}`}
      accessibilityLabel={incident.title}
      tracksViewChanges={tracking}
      onPress={onSelect ? () => onSelect(incident) : undefined}
    >
      <View style={[styles.pin, { backgroundColor: color }]}>
        <Ionicons
          name={icons[incident.category] || icons.otros}
          size={19}
          color="#FFFFFF"
        />
        {isVerified(incident) && <View style={styles.verified} />}
      </View>
    </Marker>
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
    pin: {
      width: 34,
      height: 34,
      borderRadius: 17,
      borderWidth: 2,
      borderColor: '#FFFFFF',
      alignItems: 'center',
      justifyContent: 'center',
    },
    verified: {
      position: 'absolute',
      right: -2,
      top: -2,
      width: 10,
      height: 10,
      borderRadius: 5,
      backgroundColor: '#10B981',
      borderWidth: 1,
      borderColor: '#FFFFFF',
    },
    controls: { position: 'absolute', right: 12, top: 12, gap: 7 },
    control: {
      width: 44,
      height: 44,
      borderRadius: 14,
      borderWidth: 1,
      alignItems: 'center',
      justifyContent: 'center',
      elevation: 3,
    },
  });
}
