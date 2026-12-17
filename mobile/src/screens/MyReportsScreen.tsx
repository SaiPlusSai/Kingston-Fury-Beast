import React, { useState } from 'react';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMyReports } from '../hooks/useMyReports';
import { useForegroundRefresh } from '../hooks/useForegroundRefresh';
import { useSectionGuide } from '../guidance/GuideProvider';
import { useGlassInset } from '../navigation/GlassInsetContext';
import type { MyReportsStackParamList } from '../types/navigation';
import { FilterBar } from '../components/FilterBar';
import { ReportCard } from '../components/ReportCard';
import { useHaloTheme } from '../theme';

export function MyReportsScreen({
  navigation,
}: NativeStackScreenProps<MyReportsStackParamList, 'MyReportsList'>) {
  const { colors } = useHaloTheme();
  const inset = useGlassInset();
  const [statuses, setStatuses] = useState<string[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const {
    reports,
    loading,
    loadingMore,
    error,
    refresh,
    refreshLive,
    loadMore,
  } = useMyReports(statuses, categories);
  useForegroundRefresh(refreshLive, 45000);
  useSectionGuide('reports');
  const count = statuses.length + categories.length;
  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text
          accessibilityRole="header"
          style={[styles.title, { color: colors.text }]}
        >
          Mis reportes
        </Text>
        <Text style={{ color: colors.secondary, fontSize: 16 }}>
          Sigue el estado de tus solicitudes.
        </Text>
        <View style={styles.tools}>
          <Pressable
            accessibilityRole="button"
            onPress={() => setFiltersOpen(true)}
            style={styles.action}
          >
            <Text style={{ color: colors.forestDeep, fontWeight: '700' }}>
              {count ? `Filtros (${count})` : 'Filtros'}
            </Text>
          </Pressable>
          <Text style={{ color: colors.muted, fontSize: 12 }}>
            Actualización automática
          </Text>
        </View>
      </View>
      {!!error && (
        <Pressable
          accessibilityRole="button"
          onPress={refresh}
          style={styles.action}
        >
          <Text style={{ color: colors.danger }}>{error} Reintentar</Text>
        </Pressable>
      )}
      {loading ? (
        <ActivityIndicator color={colors.primary} />
      ) : (
        <FlatList
          data={reports}
          keyExtractor={(item) => item.reportId}
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingBottom: inset + 16,
          }}
          onEndReached={loadMore}
          onEndReachedThreshold={0.4}
          ListFooterComponent={
            loadingMore ? (
              <ActivityIndicator color={colors.primary} />
            ) : undefined
          }
          ListEmptyComponent={
            <Text style={[styles.empty, { color: colors.secondary }]}>
              No hay reportes para mostrar con estos filtros.
            </Text>
          }
          renderItem={({ item }) => (
            <ReportCard
              report={item}
              onPress={() =>
                navigation.navigate('ReportDetail', { reportId: item.reportId })
              }
            />
          )}
        />
      )}
      <Modal
        visible={filtersOpen}
        animationType="slide"
        onRequestClose={() => setFiltersOpen(false)}
      >
        <SafeAreaView
          style={[styles.modal, { backgroundColor: colors.background }]}
        >
          <Text
            accessibilityRole="header"
            style={[styles.title, { color: colors.text }]}
          >
            Filtrar reportes
          </Text>
          <FilterBar
            selectedStatuses={statuses}
            selectedCategories={categories}
            onStatusesChange={setStatuses}
            onCategoriesChange={setCategories}
          />
          <Pressable
            accessibilityRole="button"
            style={styles.action}
            onPress={() => {
              setStatuses([]);
              setCategories([]);
            }}
          >
            <Text style={{ color: colors.forestDeep }}>Limpiar filtros</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            style={[styles.done, { backgroundColor: colors.brandSurface }]}
            onPress={() => setFiltersOpen(false)}
          >
            <Text style={{ color: colors.onForest, fontWeight: '700' }}>
              Ver reportes
            </Text>
          </Pressable>
        </SafeAreaView>
      </Modal>
    </View>
  );
}
const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { paddingHorizontal: 20, paddingTop: 16, gap: 6, paddingBottom: 8 },
  title: { fontSize: 30, fontWeight: '700', letterSpacing: -0.7 },
  tools: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  action: { minHeight: 44, justifyContent: 'center' },
  empty: { paddingVertical: 24, fontSize: 16 },
  modal: { flex: 1, padding: 20, gap: 16 },
  done: {
    minHeight: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
