import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useHaloTheme } from '../../theme';
import type { DashboardResult } from '../../hooks/useDashboard';

export function SummaryCards({
  active,
  today,
  alerts,
}: {
  active: DashboardResult<number>;
  today: DashboardResult<number>;
  alerts: DashboardResult<number>;
}) {
  const { colors } = useHaloTheme();
  return (
    <View style={[styles.row, { borderColor: colors.border }]}>
      {(
        [
          ['Mis reportes activos', active],
          ['Incidentes hoy', today],
          ['Alertas sin leer', alerts],
        ] as const
      ).map(([label, result], index) => (
        <View
          key={label}
          style={[
            styles.metric,
            index > 0 && { borderLeftWidth: 1, borderColor: colors.border },
          ]}
        >
          {result.state === 'loading' ? (
            <ActivityIndicator
              accessibilityLabel={`Cargando ${label}`}
              color={colors.muted}
            />
          ) : (
            <Text style={[styles.value, { color: colors.text }]}>
              {result.state === 'ready' ? result.data : 'No disponible'}
            </Text>
          )}
          <Text style={[styles.label, { color: colors.secondary }]}>
            {label}
          </Text>
        </View>
      ))}
    </View>
  );
}
const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    paddingVertical: 12,
  },
  metric: { flex: 1, paddingHorizontal: 10, gap: 3, justifyContent: 'center' },
  value: { fontSize: 26, fontWeight: '700', fontVariant: ['tabular-nums'] },
  label: { fontSize: 13, fontWeight: '500' },
});
