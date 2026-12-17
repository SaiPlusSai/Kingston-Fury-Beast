import React from 'react';
import { useGlassInset } from '../navigation/GlassInsetContext';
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
import { HaloButton } from '../components/HaloButton';
import { useDashboard } from '../hooks/useDashboard';
import { useUserLocation } from '../hooks/useUserLocation';
import { useAuthStore } from '../store/useAuthStore';
import type { MainTabParamList } from '../types/navigation';
import { useHaloStyles, type ThemeColors, type ThemeUI } from '../theme';

export function HomeScreen({
  navigation,
}: BottomTabScreenProps<MainTabParamList, 'Home'>) {
  const { styles, colors, ui } = useHaloStyles(makeStyles);
  const glassInset = useGlassInset();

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
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        glassInset > 0 && { paddingBottom: glassInset + 12 },
      ]}
    >
      <View style={styles.header}>
        <View style={styles.heroRing} pointerEvents="none" />
        <Text accessibilityRole="header" style={styles.greeting}>
          {name ? `Hola, ${name}` : 'Inicio'}
        </Text>
        <Text style={styles.headerText}>
          Consulta incidentes y alertas cerca de ti.
        </Text>
        <View style={styles.heroAction}>
          <HaloButton
            title="Nuevo reporte"
            icon="add-circle-outline"
            secondary
            onPress={createReport}
          />
        </View>
      </View>

      <View style={styles.section}>
        <Text accessibilityRole="header" style={ui.section}>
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

      <View style={[ui.card, styles.mapCard]}>
        <View style={styles.sectionHeading}>
          <View style={styles.mapTitle}>
            <Ionicons name="map-outline" color={colors.primary} size={20} />
            <Text accessibilityRole="header" style={ui.section}>
              Radar ciudadano
            </Text>
          </View>
          <Text style={styles.radius}>Radio de 5 km</Text>
        </View>
        <InteractiveMap
          key={`${location.center.latitude}:${location.center.longitude}`}
          location={location}
          incidents={incidents}
        />
        {location.state === 'loading' && (
          <View style={styles.inline}>
            <ActivityIndicator color={colors.primary} />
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
        <View style={styles.sectionHeading}>
          <Text accessibilityRole="header" style={ui.section}>
            Incidentes cercanos
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={dashboard.reload}
            hitSlop={8}
            style={styles.refresh}
          >
            <Ionicons name="refresh-outline" color={colors.forest} size={17} />
            <Text style={styles.action}>
              {hasErrors ? 'Reintentar' : 'Actualizar'}
            </Text>
          </Pressable>
        </View>
        {nearby.state === 'loading' && (
          <View style={styles.inline}>
            <ActivityIndicator color={colors.primary} />
            <Text style={styles.meta}>Cargando incidentes…</Text>
          </View>
        )}
        {nearby.state === 'error' && (
          <Text style={styles.meta}>No pudimos cargar los incidentes.</Text>
        )}
        {nearby.state === 'ready' && (
          <RecentIncidentsList incidents={incidents} />
        )}
      </View>
    </ScrollView>
  );
}

function makeStyles(colors: ThemeColors, _ui: ThemeUI) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    content: {
      padding: 16,
      paddingBottom: 30,
      gap: 20,
      alignSelf: 'center',
      width: '100%',
      maxWidth: 780,
    },
    header: {
      backgroundColor: colors.brandSurface,
      padding: 20,
      borderRadius: 22,
      gap: 7,
      overflow: 'hidden',
    },
    heroRing: {
      position: 'absolute',
      width: 168,
      height: 168,
      borderRadius: 84,
      borderWidth: 24,
      borderColor: '#FFFFFF12',
      top: -66,
      right: -28,
    },
    greeting: {
      color: colors.onForest,
      fontSize: 28,
      fontWeight: '800',
      letterSpacing: -0.6,
    },
    headerText: { color: colors.onForest, fontSize: 14, lineHeight: 21 },
    heroAction: { alignSelf: 'flex-start', marginTop: 6 },
    section: { gap: 10 },
    mapCard: { padding: 12, gap: 10 },
    mapTitle: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 7,
      flexShrink: 1,
    },
    radius: {
      color: colors.forestDeep,
      backgroundColor: colors.greenTint,
      borderRadius: 12,
      paddingHorizontal: 8,
      paddingVertical: 5,
      fontSize: 12,
      fontWeight: '600',
    },
    sectionHeading: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 5,
    },
    meta: { color: colors.secondary, fontSize: 13, lineHeight: 19 },
    refresh: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      minHeight: 44,
    },
    action: {
      color: colors.forest,
      fontSize: 14,
      fontWeight: '700',
      paddingVertical: 12,
    },
    inline: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    notice: {
      backgroundColor: colors.greenTint,
      paddingHorizontal: 12,
      paddingTop: 12,
      borderRadius: 12,
    },
  });
}
