import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useHaloTheme } from '../theme';
import { STATUS_LABELS, type ReportItem } from '../types/report';
import { reportPresentation } from '../chat/reportPresentation';
import {
  categoryFor,
  elapsedTime,
  formatDistance,
} from './dashboard/incidentPresentation';

export function ReportCard({
  report,
  onPress,
}: {
  report: ReportItem;
  onPress: () => void;
}) {
  const { colors } = useHaloTheme();
  const { title } = reportPresentation(report);
  const thumbnail = report.imageUrls?.[0] || report.imageUrl;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={'Abrir detalle de ' + title}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        { borderColor: colors.border },
        pressed && { opacity: 0.7 },
      ]}
    >
      <View style={styles.copy}>
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={2}>
          {title}
        </Text>
        <Text
          style={[
            styles.status,
            {
              color:
                report.status === 'deleted'
                  ? colors.secondary
                  : colors.forestDeep,
            },
          ]}
        >
          {STATUS_LABELS[report.status] || report.status} ·{' '}
          {categoryFor(report.category).label}
        </Text>
        <Text style={{ color: colors.secondary, fontSize: 13 }}>
          {elapsedTime(report.createdAt)}
          {typeof report.distanceKm === 'number'
            ? ' · ' + formatDistance(report.distanceKm)
            : ''}
        </Text>
      </View>
      {!!thumbnail && (
        <Image source={{ uri: thumbnail }} style={styles.image} />
      )}
      <Ionicons name="chevron-forward" size={18} color={colors.muted} />
    </Pressable>
  );
}
const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  copy: { flex: 1, gap: 4 },
  status: { fontSize: 13, fontWeight: '600' },
  title: { fontSize: 18, fontWeight: '700' },
  image: { width: 60, height: 60, borderRadius: 10 },
});
