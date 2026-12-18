import React, { useState } from 'react';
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
import { InteractiveMap } from '../components/dashboard/InteractiveMap';
import { IncidentMapExplorer } from '../components/dashboard/IncidentMapExplorer';
import { RecentIncidentsList } from '../components/dashboard/RecentIncidentsList';
import { SummaryCards } from '../components/dashboard/SummaryCards';
import { useDashboard } from '../hooks/useDashboard';
import { useForegroundRefresh } from '../hooks/useForegroundRefresh';
import { useUserLocation } from '../hooks/useUserLocation';
import { useGlassInset } from '../navigation/GlassInsetContext';
import { useAuthStore } from '../store/useAuthStore';
import type { MainTabParamList } from '../types/navigation';
import { useHaloTheme } from '../theme';
import { useSectionGuide } from '../guidance/GuideProvider';

export function HomeScreen({
  navigation,
}: BottomTabScreenProps<MainTabParamList, 'Home'>) {
  const { colors } = useHaloTheme();
  const inset = useGlassInset();
  const name = useAuthStore((state) => state.session?.user.name);
  const { location, retryLocation } = useUserLocation();
  const dashboard = useDashboard(location.center);
  useForegroundRefresh(dashboard.reload, 90000);
  useForegroundRefresh(dashboard.reloadCity, 15000);
  useSectionGuide('home');
  const [expanded, setExpanded] = useState(false);
  const [initialIds, setInitialIds] = useState<string[]>([]);
  const city = dashboard.nearby;
  const incidents = city.state === 'ready' ? city.data.incidents : [];
  function openMap(ids: string[] = []) {
    setInitialIds(ids);
    setExpanded(true);
  }
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={[styles.content, { paddingBottom: inset + 16 }]}
    >
      <View style={styles.intro}>
        <Text
          accessibilityRole="header"
          style={[styles.title, { color: colors.text }]}
        >
          {name ? `Hola, ${name}` : 'Inicio'}
        </Text>
        <Text style={[styles.body, { color: colors.secondary }]}>
          Información de la ciudad
        </Text>
        <Pressable
          accessibilityRole="button"
          style={[styles.primary, { backgroundColor: colors.brandSurface }]}
          onPress={() =>
            navigation.navigate('CreateReport', {
              coordinates:
                location.state === 'located' ? location.center : undefined,
            })
          }
        >
          <Text style={[styles.primaryText, { color: colors.onForest }]}>
            Crear reporte
          </Text>
        </Pressable>
      </View>
      <View style={styles.section}>
        <Text
          accessibilityRole="header"
          style={[styles.heading, { color: colors.text }]}
        >
          Resumen
        </Text>
        <SummaryCards
          active={dashboard.active}
          today={dashboard.today}
          alerts={dashboard.alerts}
        />
      </View>
      <View style={styles.section}>
        <View style={styles.headingRow}>
          <Text
            accessibilityRole="header"
            style={[styles.heading, { color: colors.text }]}
          >
            Mapa de incidentes
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => openMap()}
            style={styles.action}
          >
            <Text style={{ color: colors.forestDeep, fontWeight: '700' }}>
              Ampliar
            </Text>
          </Pressable>
        </View>
        {expanded ? (
          <View style={{ height: 320 }} />
        ) : (
          <InteractiveMap
            location={location}
            incidents={incidents}
            onSelect={(item) => openMap([item.reportId])}
            onGroupSelect={(items) =>
              openMap(items.map((item) => item.reportId))
            }
          />
        )}
        {city.state === 'error' && (
          <View style={styles.section}>
            <Text
              accessibilityLiveRegion="polite"
              style={{ color: colors.danger }}
            >
              {city.message || 'No se pudieron cargar los reportes del mapa.'}
            </Text>
            <Pressable
              accessibilityRole="button"
              style={styles.action}
              onPress={dashboard.reloadCity}
            >
              <Text style={{ color: colors.forestDeep, fontWeight: '700' }}>
                Reintentar carga
              </Text>
            </Pressable>
          </View>
        )}
        {location.state === 'loading' && (
          <ActivityIndicator color={colors.primary} />
        )}
        {(location.state === 'denied' || location.state === 'unavailable') && (
          <View style={styles.section}>
            <Text style={{ color: colors.secondary }}>
              Mostramos el centro de La Paz mientras tu ubicación no esté
              disponible.
            </Text>
            <Pressable
              accessibilityRole="button"
              style={styles.action}
              onPress={
                location.state === 'denied'
                  ? () => {
                      void Linking.openSettings().catch(() => undefined);
                    }
                  : retryLocation
              }
            >
              <Text style={{ color: colors.forestDeep, fontWeight: '700' }}>
                {location.state === 'denied'
                  ? 'Abrir ajustes de ubicación'
                  : 'Reintentar ubicación'}
              </Text>
            </Pressable>
          </View>
        )}
      </View>
      <View style={styles.section}>
        <Text
          accessibilityRole="header"
          style={[styles.heading, { color: colors.text }]}
        >
          Actividad reciente de la ciudad
        </Text>
        {city.state === 'loading' && (
          <ActivityIndicator color={colors.primary} />
        )}
        {city.state === 'error' && (
          <Pressable
            accessibilityRole="button"
            style={styles.action}
            onPress={dashboard.reloadCity}
          >
            <Text style={{ color: colors.forestDeep }}>
              No se pudieron cargar. Reintentar
            </Text>
          </Pressable>
        )}
        {city.state === 'ready' && (
          <RecentIncidentsList
            incidents={incidents}
            showDistance={location.state === 'located'}
          />
        )}
        {city.state === 'ready' && city.stale && (
          <Text
            accessibilityLiveRegion="polite"
            style={{ color: colors.secondary }}
          >
            No se pudo actualizar. Se muestran los últimos datos disponibles.
          </Text>
        )}
        <Text style={{ color: colors.muted, fontSize: 12 }}>
          Se actualiza automáticamente mientras estás aquí.
        </Text>
      </View>
      {expanded && (
        <IncidentMapExplorer
          location={location}
          incidents={incidents}
          initialIds={initialIds}
          stale={city.state === 'ready' && city.stale}
          error={city.state === 'error' ? city.message : undefined}
          onClose={() => setExpanded(false)}
          onRefresh={dashboard.reloadCity}
          onVote={dashboard.applyVote}
        />
      )}
    </ScrollView>
  );
}
const styles = StyleSheet.create({
  content: {
    width: '100%',
    maxWidth: 780,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: 18,
    gap: 24,
  },
  intro: { gap: 5 },
  title: { fontSize: 30, fontWeight: '700', letterSpacing: -0.8 },
  body: { fontSize: 16, lineHeight: 23 },
  primary: {
    alignSelf: 'flex-start',
    borderRadius: 14,
    paddingHorizontal: 18,
    paddingVertical: 12,
    marginTop: 9,
    minHeight: 48,
    justifyContent: 'center',
  },
  primaryText: { fontSize: 15, fontWeight: '700' },
  section: { gap: 10 },
  heading: {
    fontSize: 21,
    fontWeight: '700',
    letterSpacing: -0.4,
    flexShrink: 1,
  },
  headingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  action: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 5 },
});
