import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useHaloStyles, type ThemeColors, type ThemeUI } from '../theme';
import { STATUS_LABELS, type ReportActivity } from '../types/report';
import { elapsedTime } from './dashboard/incidentPresentation';

export function ActivityTimeline({ events }: { events: ReportActivity[] }) {
  const { styles } = useHaloStyles(makeStyles);

  return (
    <View style={styles.list}>
      {[...events]
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
        .map((event) => (
          <View key={event.id} style={styles.row}>
            <View style={styles.dot} />
            <View style={styles.copy}>
              <Text style={styles.label}>
                {event.action === 'REPORT_CREATED'
                  ? 'Reporte creado'
                  : event.action === 'AUTHORITY_ASSIGNED'
                    ? 'Autoridad asignada' +
                      (event.authorityName ? ': ' + event.authorityName : '')
                    : event.action === 'REPORT_COMMENTED'
                      ? event.authorRole === 'admin'
                        ? 'Comentario de autoridad'
                        : 'Comentario del ciudadano'
                      : `Estado actualizado${event.status ? `: ${STATUS_LABELS[event.status] ?? event.status}` : ''}`}
              </Text>
              {!!event.comment && (
                <Text style={styles.date}>{event.comment}</Text>
              )}
              <Text style={styles.date}>
                {elapsedTime(event.createdAt)} ·{' '}
                {new Date(event.createdAt).toLocaleString()}
              </Text>
            </View>
          </View>
        ))}
      {events.length === 0 && (
        <Text style={styles.date}>
          No hay eventos de seguimiento disponibles.
        </Text>
      )}
    </View>
  );
}

function makeStyles(colors: ThemeColors, _ui: ThemeUI) {
  return StyleSheet.create({
    list: { gap: 12 },
    row: { flexDirection: 'row', gap: 10 },
    dot: {
      width: 10,
      height: 10,
      borderRadius: 5,
      backgroundColor: colors.forest,
      marginTop: 5,
    },
    copy: { flex: 1, gap: 3 },
    label: { color: colors.text, fontWeight: '700' },
    date: { color: colors.muted, fontSize: 12 },
  });
}
