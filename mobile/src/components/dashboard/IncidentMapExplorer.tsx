import React, { useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { isAxiosError } from 'axios';
import { api } from '../../api/client';
import type { NearbyIncident, ReportVoteResult } from '../../api/dashboard';
import type { UserLocation } from '../../hooks/useUserLocation';
import { useHaloStyles, type ThemeColors, type ThemeUI } from '../../theme';
import { InteractiveMap } from './InteractiveMap';
import {
  categoryFor,
  elapsedTime,
  filterMapIncidents,
  mapCategories,
  mapStatus,
  type MapFilter,
} from './incidentPresentation';

type Props = {
  location: UserLocation;
  incidents: NearbyIncident[];
  initialIds?: string[];
  stale?: boolean;
  error?: string;
  onClose: () => void;
  onRefresh: () => void;
  onVote: (
    id: string,
    type: 'upvote' | 'downvote',
    result: ReportVoteResult
  ) => void;
};

const filters: { id: MapFilter; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'critical', label: 'Críticos' },
  { id: 'verified', label: 'Verificados' },
  { id: 'pending', label: 'Por validar' },
  { id: 'resolved', label: 'Resueltos' },
];

export function IncidentMapExplorer({
  location,
  incidents,
  initialIds = [],
  stale,
  error,
  onClose,
  onRefresh,
  onVote,
}: Props) {
  const { styles } = useHaloStyles(makeStyles);
  const [category, setCategory] = useState('all');
  const [filter, setFilter] = useState<MapFilter>('all');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const [ids, setIds] = useState(initialIds);
  const [selectedId, setSelectedId] = useState<string | undefined>(
    initialIds.length === 1 ? initialIds[0] : undefined
  );
  const [voting, setVoting] = useState(false);
  const [message, setMessage] = useState('');
  const visible = filterMapIncidents(incidents, category, filter);
  const selected = visible.find((item) => item.reportId === selectedId);
  const group =
    ids.length > 1 ? visible.filter((item) => ids.includes(item.reportId)) : [];

  function select(item: NearbyIncident) {
    setSelectedId(item.reportId);
    setIds([]);
    setMessage('');
    setFiltersOpen(false);
  }

  function resetSelection() {
    setSelectedId(undefined);
    setIds([]);
    setMessage('');
  }

  async function vote(voteType: 'upvote' | 'downvote') {
    if (!selected || voting) return;
    setVoting(true);
    setMessage('');
    try {
      const response = await api.post<{ data: ReportVoteResult }>(
        '/reports/' + encodeURIComponent(selected.reportId) + '/vote',
        { voteType }
      );
      onVote(selected.reportId, voteType, response.data.data);
      setMessage('Voto registrado.');
      onRefresh();
    } catch (error: unknown) {
      const status = isAxiosError(error) ? error.response?.status : undefined;
      const reason = isAxiosError(error)
        ? error.response?.data?.message
        : undefined;
      if (status === 403 && reason === 'No puedes votar tu propio reporte') {
        setMessage('No puedes votar tu propio reporte.');
      } else if (status === 403 && reason === 'Ya has votado en este reporte') {
        setMessage('Ya registraste un voto en este reporte.');
      } else if (status === 401) {
        setMessage('Tu sesión venció. Inicia sesión de nuevo.');
      } else if (status === 404) {
        setMessage('Este reporte ya no está disponible.');
        onRefresh();
      } else {
        setMessage(
          'No se pudo registrar el voto. Revisa la conexión e inténtalo de nuevo.'
        );
      }
    } finally {
      setVoting(false);
    }
  }

  function chip(label: string, active: boolean, action: () => void) {
    return (
      <Pressable
        key={label}
        accessibilityRole="button"
        accessibilityState={{ selected: active }}
        style={[styles.chip, active && styles.activeChip]}
        onPress={action}
      >
        <Text style={[styles.chipText, active && styles.activeText]}>
          {label}
        </Text>
      </Pressable>
    );
  }

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.screen}>
        <View style={styles.header}>
          <View style={styles.heading}>
            <Text accessibilityRole="header" style={styles.title}>
              Mapa de incidentes
            </Text>
            <Text style={styles.muted}>
              {visible.length} reportes visibles
              {stale ? ' · Sin conexión reciente' : ''}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            style={styles.button}
            onPress={onClose}
          >
            <Text style={styles.actionText}>Cerrar</Text>
          </Pressable>
        </View>
        <View style={styles.filterBar}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: listOpen }}
            style={styles.button}
            onPress={() => {
              setListOpen(!listOpen);
              setFiltersOpen(false);
              resetSelection();
            }}
          >
            <Text style={styles.actionText}>
              {listOpen ? 'Ver mapa' : 'Ver lista'}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: filtersOpen }}
            style={styles.button}
            onPress={() => setFiltersOpen(!filtersOpen)}
          >
            <Text style={styles.actionText}>
              {filtersOpen ? 'Ocultar filtros' : 'Filtros y leyenda'}
            </Text>
          </Pressable>
          {(category !== 'all' || filter !== 'all') && (
            <Pressable
              accessibilityRole="button"
              style={styles.button}
              onPress={() => {
                setCategory('all');
                setFilter('all');
                resetSelection();
              }}
            >
              <Text style={styles.actionText}>Restablecer</Text>
            </Pressable>
          )}
        </View>
        {!!error && (
          <Text accessibilityLiveRegion="polite" style={styles.body}>
            {error}
          </Text>
        )}
        {filtersOpen && (
          <ScrollView
            style={styles.filterPanel}
            contentContainerStyle={styles.filterContent}
          >
            <Text style={styles.label}>Estado</Text>
            <View style={styles.wrap}>
              {filters.map((item) =>
                chip(item.label, filter === item.id, () => {
                  setFilter(item.id);
                  resetSelection();
                })
              )}
            </View>
            <Text style={styles.label}>Categoría</Text>
            <View style={styles.wrap}>
              {chip('Todas', category === 'all', () => {
                setCategory('all');
                resetSelection();
              })}
              {mapCategories.map((item) =>
                chip(categoryFor(item).label, category === item, () => {
                  setCategory(item);
                  resetSelection();
                })
              )}
            </View>
            <View style={styles.wrap}>
              {mapCategories.map((item) => (
                <View key={item} style={styles.legendItem}>
                  <View
                    style={[
                      styles.dot,
                      { backgroundColor: categoryFor(item).color },
                    ]}
                  />
                  <Text style={styles.muted}>{categoryFor(item).label}</Text>
                </View>
              ))}
            </View>
          </ScrollView>
        )}
        {listOpen ? (
          <FlatList
            data={visible}
            keyExtractor={(item) => item.reportId}
            contentContainerStyle={styles.detailContent}
            ListEmptyComponent={
              <Text style={styles.muted}>
                No hay reportes para estos filtros.
              </Text>
            }
            renderItem={({ item }) => (
              <Pressable
                accessibilityRole="button"
                style={styles.listItem}
                onPress={() => select(item)}
              >
                <Text style={styles.label}>{item.title}</Text>
                <Text style={styles.muted}>
                  {categoryFor(item.category).label} · {mapStatus(item)}
                </Text>
              </Pressable>
            )}
          />
        ) : (
          <InteractiveMap
            location={location}
            incidents={visible}
            expanded
            onSelect={select}
            onGroupSelect={(items) => {
              setSelectedId(undefined);
              setIds(items.map((item) => item.reportId));
              setMessage('');
              setFiltersOpen(false);
            }}
          />
        )}
        {group.length > 0 && (
          <ScrollView
            style={styles.details}
            contentContainerStyle={styles.detailContent}
          >
            <Text accessibilityRole="header" style={styles.label}>
              Reportes en esta zona
            </Text>
            {group.map((item) => (
              <Pressable
                key={item.reportId}
                accessibilityRole="button"
                style={styles.listItem}
                onPress={() => select(item)}
              >
                <Text style={styles.label}>{item.title}</Text>
                <Text style={styles.muted}>
                  {categoryFor(item.category).label} · {mapStatus(item)}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        )}
        {selected && (
          <ScrollView
            style={styles.details}
            contentContainerStyle={styles.detailContent}
          >
            <View style={styles.detailHeader}>
              <Text style={styles.muted}>
                {categoryFor(selected.category).label} · {mapStatus(selected)}
              </Text>
              <Pressable
                accessibilityRole="button"
                style={styles.button}
                onPress={resetSelection}
              >
                <Text style={styles.actionText}>Ocultar</Text>
              </Pressable>
            </View>
            <Text accessibilityRole="header" style={styles.title}>
              {selected.title}
            </Text>
            <Text style={styles.muted}>
              {elapsedTime(selected.createdAt)}
              {selected.priority === 'critical' ? ' · Prioridad crítica' : ''}
            </Text>
            {!!selected.description && (
              <Text style={styles.body}>{selected.description}</Text>
            )}
            {selected.voteState === 'own' && (
              <Text style={styles.muted}>
                Este reporte es tuyo. No puedes votarlo.
              </Text>
            )}
            {(selected.voteState === 'upvote' ||
              selected.voteState === 'downvote') && (
              <Text style={styles.muted}>
                Ya registraste un voto en este reporte.
              </Text>
            )}
            {selected.status !== 'resolved' &&
              (!selected.voteState || selected.voteState === 'available') && (
                <View style={styles.wrap}>
                  <Pressable
                    accessibilityRole="button"
                    disabled={voting}
                    style={styles.button}
                    onPress={() => void vote('upvote')}
                  >
                    <Text style={styles.actionText}>Sí, está ahí</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    disabled={voting}
                    style={styles.button}
                    onPress={() => void vote('downvote')}
                  >
                    <Text style={styles.actionText}>Es falso</Text>
                  </Pressable>
                </View>
              )}
            {!!message && (
              <Text accessibilityLiveRegion="polite" style={styles.body}>
                {message}
              </Text>
            )}
          </ScrollView>
        )}
      </SafeAreaView>
    </Modal>
  );
}

function makeStyles(colors: ThemeColors, _ui: ThemeUI) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    header: {
      paddingHorizontal: 18,
      paddingTop: 8,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    heading: { flex: 1, gap: 3 },
    title: { color: colors.text, fontSize: 22, fontWeight: '700' },
    label: { color: colors.text, fontSize: 16, fontWeight: '700' },
    muted: { color: colors.secondary, fontSize: 14 },
    body: { color: colors.text, fontSize: 16, lineHeight: 23 },
    actionText: { color: colors.forestDeep, fontWeight: '700', fontSize: 14 },
    filterBar: {
      paddingHorizontal: 18,
      paddingVertical: 5,
      flexDirection: 'row',
      gap: 8,
    },
    filterPanel: { maxHeight: 260, backgroundColor: colors.surface },
    filterContent: { padding: 14, gap: 8 },
    wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
    button: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
    chip: {
      minHeight: 44,
      justifyContent: 'center',
      paddingHorizontal: 12,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.controlBorder,
    },
    activeChip: {
      backgroundColor: colors.brandSurface,
      borderColor: colors.brandSurface,
    },
    chipText: { color: colors.text, fontSize: 14 },
    activeText: { color: colors.onForest, fontWeight: '700' },
    legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    dot: { width: 12, height: 12, borderRadius: 6 },
    details: { maxHeight: 260, flexGrow: 0, backgroundColor: colors.surface },
    detailContent: { padding: 16, gap: 6 },
    detailHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    listItem: {
      minHeight: 48,
      justifyContent: 'center',
      borderBottomWidth: 1,
      borderColor: colors.border,
      paddingVertical: 6,
    },
  });
}
