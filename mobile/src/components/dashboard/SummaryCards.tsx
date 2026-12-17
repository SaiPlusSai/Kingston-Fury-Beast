import React from 'react';
import { useHaloStyles, type ThemeColors, type ThemeUI } from '../../theme';
import Ionicons from '@expo/vector-icons/Ionicons';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import type { DashboardResult } from '../../hooks/useDashboard';

type Card = {
  label: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  tone: string;
  surface: string;
  result: DashboardResult<number>;
};

export function SummaryCards({
  active,
  today,
  alerts,
}: {
  active: DashboardResult<number>;
  today: DashboardResult<number>;
  alerts: DashboardResult<number>;
}) {
  const { styles, colors, ui } = useHaloStyles(makeStyles);

  const { width, fontScale } = useWindowDimensions();
  const stack = width < 340 || fontScale > 1.25;
  const cards: Card[] = [
    {
      label: 'Mis reportes activos',
      icon: 'document-text-outline',
      tone: colors.forest,
      surface: colors.greenTint,
      result: active,
    },
    {
      label: 'Incidentes cercanos hoy',
      icon: 'location-outline',
      tone: colors.forest,
      surface: colors.greenTint,
      result: today,
    },
    {
      label: 'Alertas sin leer',
      icon: 'notifications-outline',
      tone: colors.amber,
      surface: colors.amberTint,
      result: alerts,
    },
  ];
  return (
    <View style={[styles.row, stack && styles.stack]}>
      {cards.map(({ label, icon, tone, surface, result }) => (
        <View
          key={label}
          style={[ui.card, styles.card, stack && styles.stackCard]}
        >
          <View style={[styles.icon, { backgroundColor: surface }]}>
            <Ionicons name={icon} color={tone} size={19} />
          </View>
          {result.state === 'loading' && (
            <ActivityIndicator
              accessibilityLabel={`Cargando ${label}`}
              color={tone}
              style={styles.loading}
            />
          )}
          {result.state === 'error' && (
            <Text style={styles.error}>No disponible</Text>
          )}
          {result.state === 'ready' && (
            <Text style={styles.value}>{result.data}</Text>
          )}
          <Text style={styles.label}>{label}</Text>
        </View>
      ))}
    </View>
  );
}

function makeStyles(colors: ThemeColors, _ui: ThemeUI) {
  return StyleSheet.create({
    row: { flexDirection: 'row', gap: 8 },
    stack: { flexDirection: 'column' },
    stackCard: { flex: 0 },
    card: {
      flex: 1,
      minWidth: 0,
      padding: 11,
      gap: 5,
    },
    icon: {
      height: 32,
      width: 32,
      borderRadius: 11,
      justifyContent: 'center',
      alignItems: 'center',
    },
    label: { color: colors.secondary, fontSize: 13, fontWeight: '600' },
    value: { color: colors.text, fontSize: 26, fontWeight: '800' },
    loading: { alignSelf: 'flex-start', minHeight: 32 },
    error: { color: colors.danger, fontSize: 13, fontWeight: '600' },
  });
}
