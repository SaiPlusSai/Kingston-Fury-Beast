import React from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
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
  const cards: Card[] = [
    {
      label: 'Mis reportes activos',
      icon: 'document-text-outline',
      tone: '#1745A5',
      surface: '#E8EFFF',
      result: active,
    },
    {
      label: 'Incidentes cercanos hoy',
      icon: 'location-outline',
      tone: '#0F766E',
      surface: '#DFF5F0',
      result: today,
    },
    {
      label: 'Alertas sin leer',
      icon: 'notifications-outline',
      tone: '#9A3412',
      surface: '#FCECE3',
      result: alerts,
    },
  ];
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {cards.map(({ label, icon, tone, surface, result }) => (
        <View key={label} style={styles.card}>
          <View style={[styles.icon, { backgroundColor: surface }]}>
            <Ionicons name={icon} color={tone} size={19} />
          </View>
          <Text style={styles.label}>{label}</Text>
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
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: 10 },
  card: {
    width: 134,
    borderRadius: 18,
    padding: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DCE6F0',
    gap: 7,
  },
  icon: {
    height: 32,
    width: 32,
    borderRadius: 11,
    justifyContent: 'center',
    alignItems: 'center',
  },
  label: { color: '#334155', fontSize: 13, fontWeight: '600' },
  value: { color: '#142C52', fontSize: 26, fontWeight: '800' },
  loading: { alignSelf: 'flex-start', minHeight: 32 },
  error: { color: '#9C241B', fontSize: 13, fontWeight: '600' },
});
