import { StyleSheet, View } from 'react-native';
import type { NearbyIncident } from '../../api/dashboard';
import type { UserLocation } from '../../hooks/useUserLocation';
import { useHaloStyles, type ThemeColors } from '../../theme';
import HaloMap from '../maps/HaloMap';

type Props = {
  location: UserLocation;
  incidents: NearbyIncident[];
  expanded?: boolean;
};

export function InteractiveMap({
  location,
  incidents,
  expanded = false,
}: Props) {
  const { styles } = useHaloStyles(makeStyles);
  return (
    <View style={[styles.frame, expanded && styles.expanded]}>
      <HaloMap
        dom={{ scrollEnabled: false, nestedScrollEnabled: true }}
        label="Mapa de incidentes"
        mode="incidents"
        center={location.center}
        incidents={incidents}
        userPosition={
          location.state === 'located'
            ? { ...location.center, accuracy: location.accuracy }
            : undefined
        }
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
