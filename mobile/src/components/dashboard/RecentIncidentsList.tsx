import React, { useMemo, useState } from 'react';
import { useHaloStyles, type ThemeColors, type ThemeUI } from '../../theme';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { NearbyIncident } from '../../api/dashboard';
import {
  categoryFor,
  recentIncidents,
  elapsedTime,
  formatDistance,
} from './incidentPresentation';

export function RecentIncidentsList({
  incidents,
  showDistance,
}: {
  incidents: NearbyIncident[];
  showDistance: boolean;
}) {
  const { styles, colors, ui } = useHaloStyles(makeStyles);
  const [limit, setLimit] = useState(15);
  const visible = useMemo(
    () => recentIncidents(incidents, limit),
    [incidents, limit]
  );

  if (!incidents.length)
    return (
      <View style={[ui.card, styles.emptyCard]}>
        <Ionicons
          name="checkmark-circle-outline"
          color={colors.primary}
          size={23}
        />
        <Text style={styles.empty}>
          No hay incidentes públicos disponibles.
        </Text>
      </View>
    );

  return (
    <View style={[ui.card, styles.list]}>
      {visible.map((incident) => {
        const category = categoryFor(incident.category);
        return (
          <View key={incident.reportId} style={styles.item}>
            <View style={[styles.dot, { backgroundColor: category.color }]} />
            <View style={styles.text}>
              <Text style={styles.category}>{category.label}</Text>
              <Text style={styles.title}>{incident.title}</Text>
              <Text style={styles.details}>
                {showDistance
                  ? `${formatDistance(incident.distanceKm)} · `
                  : ''}
                {elapsedTime(incident.createdAt)}
              </Text>
            </View>
          </View>
        );
      })}
      {limit < incidents.length && (
        <Pressable
          accessibilityRole="button"
          onPress={() => setLimit((value) => value + 15)}
          style={styles.more}
        >
          <Text style={{ color: colors.forestDeep, fontWeight: '700' }}>
            Ver más incidentes
          </Text>
        </Pressable>
      )}
    </View>
  );
}

function makeStyles(colors: ThemeColors, _ui: ThemeUI) {
  return StyleSheet.create({
    list: {
      paddingHorizontal: 13,
    },
    item: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      paddingVertical: 13,
      gap: 10,
    },
    more: { minHeight: 48, justifyContent: 'center', alignItems: 'center' },
    dot: { width: 9, height: 9, marginTop: 5, borderRadius: 5 },
    text: { flex: 1, gap: 2 },
    category: { color: colors.secondary, fontSize: 12, fontWeight: '600' },
    title: { color: colors.text, fontSize: 15, fontWeight: '700' },
    details: { color: colors.secondary, fontSize: 13 },
    emptyCard: {
      padding: 14,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 9,
    },
    empty: { flex: 1, color: colors.secondary, lineHeight: 20 },
  });
}
