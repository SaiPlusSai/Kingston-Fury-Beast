import React from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { markerLimit } from '../api/dashboard';
import { InteractiveMap } from '../components/dashboard/InteractiveMap';
import { RecentIncidentsList } from '../components/dashboard/RecentIncidentsList';
import { SummaryCards } from '../components/dashboard/SummaryCards';
import { useDashboard } from '../hooks/useDashboard';
import { useUserLocation } from '../hooks/useUserLocation';
import { useAuthStore } from '../store/useAuthStore';
import type { MainTabParamList } from '../types/navigation';

export function HomeScreen({
  navigation,
}: BottomTabScreenProps<MainTabParamList, 'Home'>) {
  const name = useAuthStore((state) => state.session?.user.name);
  const { location, retryLocation } = useUserLocation();
  const dashboard = useDashboard(location.center, location.state !== 'loading');
  const nearby =
    location.state === 'loading'
      ? { state: 'loading' as const }
      : dashboard.nearby;
  const incidents = nearby.state === 'ready' ? nearby.data.incidents : [];
  const hasErrors = [
    nearby,
    dashboard.active,
    dashboard.today,
    dashboard.alerts,
  ].some(({ state }) => state === 'error');

  function createReport() {
    navigation.navigate('CreateReport', {
      coordinates: location.state === 'located' ? location.center : undefined,
    });
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <View style={styles.brand}>
          <Ionicons name="shield-checkmark" color="#ABE9D8" size={20} />
          <Text style={styles.brandText}>HALO</Text>
        </View>
        <Text accessibilityRole="header" style={styles.greeting}>
          {name ? `Hola, ${name}` : 'Inicio'}
        </Text>
        <Text style={styles.headerText}>Incidentes y alertas de tu zona</Text>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeading}>
          <Text accessibilityRole="header" style={styles.title}>
            Mapa de incidentes
          </Text>
          <Text style={styles.meta}>Radio de 5 km</Text>
        </View>
        <InteractiveMap
          key={`${location.center.latitude}:${location.center.longitude}`}
          location={location}
          incidents={incidents}
          onCreate={createReport}
        />
        {location.state === 'loading' && (
          <View style={styles.inline}>
            <ActivityIndicator color="#1745A5" />
            <Text style={styles.meta}>Buscando tu ubicación…</Text>
          </View>
        )}
        {location.state === 'denied' && (
          <View style={styles.notice}>
            <Text style={styles.meta}>
              Mostramos el centro de La Paz. Habilita tu ubicación para ver
              incidentes cerca de ti.
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                void Linking.openSettings().catch(() => undefined);
              }}
            >
              <Text style={styles.action}>Abrir ajustes</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={retryLocation}>
              <Text style={styles.action}>Actualizar ubicación</Text>
            </Pressable>
          </View>
        )}
        {location.state === 'unavailable' && (
          <View style={styles.notice}>
            <Text style={styles.meta}>
              No pudimos ubicarte. Mostramos el centro de La Paz.
            </Text>
            <Pressable accessibilityRole="button" onPress={retryLocation}>
              <Text style={styles.action}>Reintentar ubicación</Text>
            </Pressable>
          </View>
        )}
        {nearby.state === 'ready' && nearby.data.total > markerLimit && (
          <Text style={styles.meta}>
            Mostrando los {markerLimit} incidentes más cercanos de{' '}
            {nearby.data.total}.
          </Text>
        )}
      </View>

      <View style={styles.section}>
        <Text accessibilityRole="header" style={styles.title}>
          Resumen
        </Text>
        <SummaryCards
          active={dashboard.active}
          today={
            location.state === 'loading'
              ? { state: 'loading' }
              : dashboard.today
          }
          alerts={dashboard.alerts}
        />
      </View>

      <View style={styles.section}>
        <Text accessibilityRole="header" style={styles.title}>
          Incidentes cercanos
        </Text>
        {nearby.state === 'loading' && (
          <View style={styles.inline}>
            <ActivityIndicator color="#1745A5" />
            <Text style={styles.meta}>Cargando incidentes…</Text>
          </View>
        )}
        {nearby.state === 'error' && (
          <Text style={styles.meta}>No pudimos cargar los incidentes.</Text>
        )}
        {nearby.state === 'ready' && (
          <RecentIncidentsList incidents={incidents} />
        )}
        <Pressable accessibilityRole="button" onPress={dashboard.reload}>
          <Text style={styles.action}>
            {hasErrors ? 'Reintentar datos' : 'Actualizar datos'}
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F2F6FB' },
  content: { padding: 16, paddingBottom: 30, gap: 19 },
  header: {
    backgroundColor: '#132D57',
    paddingHorizontal: 20,
    paddingVertical: 17,
    borderRadius: 22,
    gap: 5,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  brandText: {
    color: '#ABE9D8',
    fontWeight: '800',
    fontSize: 13,
    letterSpacing: 2,
  },
  greeting: { color: '#FFFFFF', fontSize: 25, fontWeight: '800' },
  headerText: { color: '#D6E2F4', fontSize: 14 },
  section: { gap: 8 },
  sectionHeading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    gap: 5,
  },
  title: { color: '#142C52', fontSize: 19, fontWeight: '800' },
  meta: { color: '#475569', fontSize: 13 },
  action: {
    color: '#1745A5',
    fontSize: 14,
    fontWeight: '700',
    paddingVertical: 12,
  },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  notice: {
    backgroundColor: '#E8EFFF',
    paddingHorizontal: 12,
    paddingTop: 12,
    borderRadius: 12,
  },
});
