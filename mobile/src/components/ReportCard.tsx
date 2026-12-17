import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useHaloStyles, type ThemeColors, type ThemeUI } from '../theme';
import { STATUS_LABELS, type ReportItem } from '../types/report';
import { elapsedTime, formatDistance } from './dashboard/incidentPresentation';

export function ReportCard({
  report,
  onPress,
}: {
  report: ReportItem;
  onPress: () => void;
}) {
  const { styles, colors } = useHaloStyles(makeStyles);
  const thumbnail = report.imageUrls?.[0] || report.imageUrl;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={'Abrir detalle de ' + report.title}
      onPress={onPress}
      style={styles.card}
    >
      {!!thumbnail && (
        <Image source={{ uri: thumbnail }} style={styles.thumbnail} />
      )}
      <View style={styles.heading}>
        <Text style={styles.title}>{report.title}</Text>
        <Ionicons name="chevron-forward" color={colors.forest} size={18} />
      </View>
      <Text style={styles.badge}>
        {STATUS_LABELS[report.status] || report.status}
      </Text>
      <Text style={styles.meta}>
        {report.reportId} · {elapsedTime(report.createdAt)}
        {typeof report.distanceKm === 'number'
          ? ' · ' + formatDistance(report.distanceKm)
          : ''}
      </Text>
      <Text style={styles.meta} numberOfLines={2}>
        {report.description}
      </Text>
    </Pressable>
  );
}

function makeStyles(colors: ThemeColors, ui: ThemeUI) {
  return StyleSheet.create({
    card: { ...ui.card, padding: 15, marginBottom: 10, gap: 6 },
    thumbnail: { width: '100%', height: 100, borderRadius: 8 },
    heading: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 8,
    },
    title: { color: colors.text, fontSize: 16, fontWeight: '700', flex: 1 },
    badge: { color: colors.forest, fontWeight: '700' },
    meta: { color: colors.muted, fontSize: 13 },
  });
}
