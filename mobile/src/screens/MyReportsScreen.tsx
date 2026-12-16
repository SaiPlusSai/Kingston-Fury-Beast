import React, { useEffect, useState } from 'react';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { api, type ApiResponse } from '../api/client';
import type { MyReportsStackParamList } from '../types/navigation';
import {
  STATUS_LABELS,
  type PaginatedReports,
  type ReportItem,
} from '../types/report';

const STATUS_FILTERS: { label: string; value?: string }[] = [
  { label: 'Todos' },
  { label: 'Pendiente', value: 'pending' },
  { label: 'En Progreso', value: 'in_progress' },
  { label: 'Resuelto', value: 'resolved' },
];

export function MyReportsScreen({
  navigation,
}: NativeStackScreenProps<MyReportsStackParamList, 'MyReportsList'>) {
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [selectedStatus, setSelectedStatus] = useState<string | undefined>();
  const [refreshTick, setRefreshTick] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    void api
      .get<ApiResponse<PaginatedReports>>('/reports', {
        params: {
          limit: 30,
          ...(selectedStatus ? { status: selectedStatus } : {}),
        },
      })
      .then(({ data }) => {
        if (!active) return;
        const list = data.data?.data ?? [];
        setReports(list.filter((item) => item.status !== 'deleted'));
      })
      .catch(() => {
        if (!active) return;
        setError(
          'No se pudieron cargar tus reportes. Desliza para reintentar.'
        );
      })
      .finally(() => {
        if (!active) return;
        setLoading(false);
        setRefreshing(false);
      });

    return () => {
      active = false;
    };
  }, [selectedStatus, refreshTick]);

  return (
    <View style={styles.container}>
      <Text accessibilityRole="header" style={styles.title}>
        Mis Reportes
      </Text>

      <View style={styles.filters}>
        {STATUS_FILTERS.map((filter) => {
          const active = selectedStatus === filter.value;
          return (
            <Pressable
              key={filter.label}
              accessibilityRole="button"
              accessibilityLabel={`Filtrar por ${filter.label}`}
              onPress={() => {
                setError('');
                setLoading(true);
                setSelectedStatus(filter.value);
              }}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {filter.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {!!error && (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      )}

      {loading ? (
        <ActivityIndicator size="large" color="#38BDF8" style={styles.loader} />
      ) : (
        <FlatList
          data={reports}
          keyExtractor={(item) => item.reportId}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setError('');
                setRefreshing(true);
                setRefreshTick((n) => n + 1);
              }}
              tintColor="#38BDF8"
            />
          }
          ListEmptyComponent={
            <Text style={styles.empty}>
              No tienes reportes registrados con el filtro actual.
            </Text>
          }
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Abrir detalle de ${item.title}`}
              onPress={() =>
                navigation.navigate('ReportDetail', {
                  reportId: item.reportId,
                })
              }
              style={styles.card}
            >
              <View style={styles.cardHeader}>
                <Text style={styles.reportId}>{item.reportId}</Text>
                <Text style={styles.badge}>
                  {STATUS_LABELS[item.status] || item.status}
                </Text>
              </View>
              <Text style={styles.cardTitle}>{item.title}</Text>
              <Text style={styles.cardMeta} numberOfLines={2}>
                {item.description}
              </Text>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
    padding: 16,
    gap: 12,
  },
  title: {
    color: '#F8FAFC',
    fontSize: 22,
    fontWeight: '800',
  },
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    backgroundColor: '#1E293B',
    borderColor: '#334155',
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  chipActive: {
    backgroundColor: '#0284C7',
    borderColor: '#38BDF8',
  },
  chipText: {
    color: '#CBD5E1',
    fontSize: 12,
    fontWeight: '600',
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  error: {
    color: '#FCA5A5',
    fontSize: 13,
  },
  loader: {
    marginTop: 24,
  },
  empty: {
    color: '#94A3B8',
    textAlign: 'center',
    marginTop: 32,
  },
  card: {
    backgroundColor: '#1E293B',
    borderColor: '#334155',
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    gap: 6,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  reportId: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '600',
  },
  badge: {
    color: '#38BDF8',
    fontSize: 12,
    fontWeight: '700',
  },
  cardTitle: {
    color: '#F8FAFC',
    fontSize: 16,
    fontWeight: '700',
  },
  cardMeta: {
    color: '#CBD5E1',
    fontSize: 13,
  },
});
