import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';
import type { NearbyIncident } from '../../api/dashboard';
import type { UserLocation } from '../../hooks/useUserLocation';
import { useHaloStyles, type ThemeColors } from '../../theme';
import HaloMap from '../maps/HaloMap';

type Props = {
  location: UserLocation;
  incidents: NearbyIncident[];
  expanded?: boolean;
  onSelect?: (incident: NearbyIncident) => void;
  onGroupSelect?: (incidents: NearbyIncident[]) => void;
};

export function InteractiveMap({
  location,
  incidents,
  expanded = false,
  onSelect,
  onGroupSelect,
}: Props) {
  const { styles } = useHaloStyles(makeStyles);
  const select = useCallback(
    async (ids: string[]) => {
      const selected = ids.flatMap((id) =>
        incidents.filter((item) => item.reportId === id)
      );
      if (selected.length === 1) onSelect?.(selected[0]);
      else if (selected.length) onGroupSelect?.(selected);
    },
    [incidents, onSelect, onGroupSelect]
  );
  return (
    <View style={[styles.frame, expanded && styles.expanded]}>
      <HaloMap
        dom={{ scrollEnabled: false, nestedScrollEnabled: true }}
        label="Mapa de incidentes"
        mode="incidents"
        showControls={expanded}
        center={location.center}
        incidents={incidents}
        userPosition={
          location.state === 'located'
            ? { ...location.center, accuracy: location.accuracy }
            : undefined
        }
        onIncidentPress={onSelect || onGroupSelect ? select : undefined}
      />
    </View>
  );
}

function makeStyles(colors: ThemeColors) {
  return StyleSheet.create({
    expanded: { flex: 1, height: undefined, borderRadius: 0 },
    frame: {
      height: 320,
      backgroundColor: colors.inset,
      borderRadius: 15,
      overflow: 'hidden',
    },
  });
}
