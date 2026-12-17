import React, { useState } from 'react';
import { useHaloStyles, type ThemeColors, type ThemeUI } from '../theme';
import Ionicons from '@expo/vector-icons/Ionicons';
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
import { useMyReports } from '../hooks/useMyReports';
import type { MyReportsStackParamList } from '../types/navigation';
import { categories, STATUS_LABELS } from '../types/report';

const STATUS_FILTERS: { label: string; value?: string }[] = [
  { label: 'Todos' },
  { label: 'Pendiente', value: 'pending' },
  { label: 'En Progreso', value: 'in_progress' },
  { label: 'Resuelto', value: 'resolved' },
];

export function MyReportsScreen({
  navigation,
}: NativeStackScreenProps<MyReportsStackParamList, 'MyReportsList'>) {
  const { styles, colors, ui } = useHaloStyles(makeStyles);

  const [selectedStatus, setSelectedStatus] = useState<string | undefined>();
  const [selectedCategory, setSelectedCategory] = useState<
    string | undefined
  >();
  const {
    reports,
    loading,
    refreshing,
    loadingMore,
    error,
    refresh,
    loadMore,
  } = useMyReports(selectedStatus, selectedCategory);

  return (
    <View style={styles.container}>
      <Text accessibilityRole="header" style={styles.title}>
        Mis Reportes
      </Text>
      <Text style={ui.body}>
        Consulta el estado de tus reportes y su seguimiento.
      </Text>

      <View style={styles.filters}>
        {STATUS_FILTERS.map((filter) => {
          const active = selectedStatus === filter.value;
          return (
            <Pressable
              key={filter.label}
              accessibilityRole="button"
              accessibilityLabel={`Filtrar por ${filter.label}`}
              accessibilityState={{ selected: active }}
              onPress={() => {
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

      <View style={styles.filters}>
        {[[undefined, 'Todas'], ...categories].map(([value, label]) => (
          <Pressable
            key={value ?? 'all'}
            accessibilityRole="button"
            accessibilityLabel={`Categoría ${label}`}
            accessibilityState={{ selected: selectedCategory === value }}
            onPress={() => setSelectedCategory(value)}
            style={[
              styles.chip,
              selectedCategory === value && styles.chipActive,
            ]}
          >
            <Text
              style={[
                styles.chipText,
                selectedCategory === value && styles.chipTextActive,
              ]}
            >
              {label}
            </Text>
          </Pressable>
        ))}
      </View>

      {!!error && (
        <View>
          <Text accessibilityRole="alert" style={styles.error}>
            {error}
          </Text>
          <Text
            accessibilityRole="button"
            style={styles.chipText}
            onPress={reports.length ? loadMore : refresh}
          >
            Reintentar
          </Text>
        </View>
      )}

      {loading ? (
        <ActivityIndicator
          size="large"
          color={colors.primary}
          style={styles.loader}
        />
      ) : (
        <FlatList
          data={reports}
          keyExtractor={(item) => item.reportId}
          onEndReached={loadMore}
          onEndReachedThreshold={0.4}
          ListFooterComponent={
            loadingMore ? (
              <ActivityIndicator color={colors.primary} />
            ) : undefined
          }
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                refresh();
              }}
              tintColor={colors.primary}
            />
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons
                name="document-outline"
                size={25}
                color={colors.primary}
              />
              <Text style={styles.emptyText}>
                No tienes reportes registrados con el filtro actual.
              </Text>
            </View>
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
                <Text
                  style={[
                    styles.badge,
                    item.status === 'pending' && styles.pendingBadge,
                  ]}
                >
                  {STATUS_LABELS[item.status] || item.status}
                </Text>
              </View>
              <View style={styles.cardHeading}>
                <Text style={styles.cardTitle}>{item.title}</Text>
                <Ionicons
                  name="chevron-forward"
                  color={colors.forest}
                  size={18}
                />
              </View>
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

function makeStyles(colors: ThemeColors, ui: ThemeUI) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
      padding: 16,
      gap: 12,
      width: '100%',
      maxWidth: 690,
      alignSelf: 'center',
    },
    title: ui.title,
    filters: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    chip: {
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 18,
      paddingHorizontal: 12,
      paddingVertical: 6,
      minHeight: 42,
      justifyContent: 'center',
    },
    chipActive: {
      backgroundColor: colors.forest,
      borderColor: colors.forest,
    },
    chipText: {
      color: colors.secondary,
      fontSize: 12,
      fontWeight: '600',
    },
    chipTextActive: {
      color: colors.surface,
    },
    error: {
      color: colors.danger,
      fontSize: 13,
    },
    loader: {
      marginTop: 24,
    },
    empty: {
      ...ui.card,
      alignItems: 'center',
      padding: 24,
      gap: 9,
      marginTop: 6,
    },
    emptyText: { ...ui.body, textAlign: 'center' },
    card: {
      ...ui.card,
      padding: 15,
      marginBottom: 10,
      gap: 6,
    },
    cardHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 7,
    },
    cardHeading: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    reportId: {
      color: colors.muted,
      fontSize: 12,
      fontWeight: '600',
    },
    badge: {
      color: colors.forestDeep,
      backgroundColor: colors.greenTint,
      paddingHorizontal: 9,
      paddingVertical: 4,
      borderRadius: 9,
      fontSize: 12,
      fontWeight: '700',
    },
    pendingBadge: { color: colors.amber, backgroundColor: colors.amberTint },
    cardTitle: {
      flex: 1,
      color: colors.text,
      fontSize: 16,
      fontWeight: '700',
    },
    cardMeta: {
      color: colors.secondary,
      fontSize: 13,
    },
  });
}
