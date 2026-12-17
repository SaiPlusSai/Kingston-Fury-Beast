import React, { useState } from 'react';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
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
import { ReportCard } from '../components/ReportCard';
import { categories as reportCategories, STATUS_LABELS } from '../types/report';
import { useHaloTheme } from '../theme';

export function MyReportsScreen({
  navigation,
}: NativeStackScreenProps<MyReportsStackParamList, 'MyReportsList'>) {
  const { colors } = useHaloTheme();
  const inset = useGlassInset();
  const [statuses, setStatuses] = useState<string[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [draftStatuses, setDraftStatuses] = useState<string[]>([]);
  const [draftCategories, setDraftCategories] = useState<string[]>([]);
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
    <SafeAreaView
      edges={['top']}
      style={[styles.screen, { backgroundColor: colors.background }]}
    >
      <View style={styles.header}>
        <Text
          accessibilityRole="header"
          style={[styles.title, { color: colors.text }]}
        >
          Mis reportes
        </Text>
        <Text style={{ color: colors.secondary, fontSize: 16 }}>
          Consulta el estado y el historial de tus reportes.
        </Text>
        <View style={styles.tools}>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setDraftStatuses(statuses);
              setDraftCategories(categories);
              setFiltersOpen(true);
            }}
            style={styles.action}
          >
            <Text style={{ color: colors.forestDeep, fontWeight: '700' }}>
              {count ? `Filtros (${count})` : 'Filtros'}
            </Text>
          </Pressable>
          <Text
            accessibilityLiveRegion="polite"
            style={{ color: colors.secondary, fontSize: 14 }}
          >
            {loading
              ? 'Cargando…'
              : `${reports.length} ${reports.length === 1 ? 'reporte mostrado' : 'reportes mostrados'}`}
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
            error ? undefined : (
              <View style={styles.empty}>
                <Text style={[styles.emptyTitle, { color: colors.text }]}>
                  {count ? 'Sin resultados' : 'Aún no tienes reportes'}
                </Text>
                <Text style={{ color: colors.secondary, fontSize: 16 }}>
                  {count
                    ? 'Prueba con otros filtros para ver más reportes.'
                    : 'Tus reportes aparecerán aquí cuando envíes uno.'}
                </Text>
              </View>
            )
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
          <ScrollView>
            <FilterOptions
              title="Estado"
              options={Object.entries(STATUS_LABELS)}
              selected={draftStatuses}
              onChange={setDraftStatuses}
            />
            <FilterOptions
              title="Categoría"
              options={reportCategories}
              selected={draftCategories}
              onChange={setDraftCategories}
            />
          </ScrollView>
          <Pressable
            accessibilityRole="button"
            style={styles.action}
            onPress={() => {
              setDraftStatuses([]);
              setDraftCategories([]);
            }}
          >
            <Text style={{ color: colors.forestDeep }}>Limpiar filtros</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            style={[styles.done, { backgroundColor: colors.brandSurface }]}
            onPress={() => {
              setStatuses(draftStatuses);
              setCategories(draftCategories);
              setFiltersOpen(false);
            }}
          >
            <Text style={{ color: colors.onForest, fontWeight: '700' }}>
              Ver reportes
            </Text>
          </Pressable>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

function FilterOptions({
  title,
  options,
  selected,
  onChange,
}: {
  title: string;
  options: readonly (readonly [string, string])[];
  selected: string[];
  onChange: (values: string[]) => void;
}) {
  const { colors } = useHaloTheme();
  return (
    <View style={{ marginBottom: 20 }}>
      <Text
        accessibilityRole="header"
        style={[styles.emptyTitle, { color: colors.text }]}
      >
        {title}
      </Text>
      {options.map(([value, label]) => {
        const checked = selected.includes(value);
        return (
          <Pressable
            key={value}
            accessibilityRole="checkbox"
            accessibilityState={{ checked }}
            style={[styles.option, { borderColor: colors.border }]}
            onPress={() =>
              onChange(
                checked
                  ? selected.filter((item) => item !== value)
                  : [...selected, value]
              )
            }
          >
            <Text style={{ color: colors.text, fontSize: 16 }}>{label}</Text>
            <Text style={{ color: colors.forestDeep, fontWeight: '700' }}>
              {checked ? '✓' : ''}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { paddingHorizontal: 20, paddingTop: 12, gap: 8, paddingBottom: 8 },
  title: { fontSize: 27, fontWeight: '700', letterSpacing: -0.5 },
  tools: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  action: { minHeight: 44, justifyContent: 'center' },
  empty: { paddingVertical: 28, gap: 8 },
  emptyTitle: { fontSize: 19, fontWeight: '700' },
  option: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
  },
  modal: { flex: 1, padding: 20, gap: 16 },
  done: {
    minHeight: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
