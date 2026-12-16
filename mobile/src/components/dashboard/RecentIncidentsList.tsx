import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { NearbyIncident } from '../../api/dashboard';
import {
  categoryFor,
  closestIncidents,
  elapsedTime,
  formatDistance,
} from './incidentPresentation';

export function RecentIncidentsList({
  incidents,
}: {
  incidents: NearbyIncident[];
}) {
  if (!incidents.length)
    return (
      <Text style={styles.empty}>No hay incidentes en un radio de 5 km.</Text>
    );

  return (
    <View style={styles.list}>
      {closestIncidents(incidents).map((incident) => {
        const category = categoryFor(incident.category);
        return (
          <View key={incident.reportId} style={styles.item}>
            <View style={[styles.dot, { backgroundColor: category.color }]} />
            <View style={styles.text}>
              <Text style={styles.category}>{category.label}</Text>
              <Text style={styles.title}>{incident.title}</Text>
              <Text style={styles.details}>
                {formatDistance(incident.distanceKm)} ·{' '}
                {elapsedTime(incident.createdAt)}
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingHorizontal: 13,
    paddingBottom: 8,
    borderWidth: 1,
    borderColor: '#DCE6F0',
  },
  item: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 10,
    gap: 10,
  },
  dot: { width: 9, height: 9, marginTop: 5, borderRadius: 5 },
  text: { flex: 1, gap: 2 },
  category: { color: '#475569', fontSize: 12, fontWeight: '600' },
  title: { color: '#142C52', fontSize: 15, fontWeight: '700' },
  details: { color: '#475569', fontSize: 13 },
  empty: { color: '#475569', paddingVertical: 8 },
});
