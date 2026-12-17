import React, { useState } from 'react';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import {
  ActivityIndicator,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { markerLimit } from '../api/dashboard';
import { InteractiveMap } from '../components/dashboard/InteractiveMap';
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
  const dashboard = useDashboard(location.center, location.state !== 'loading');
  useForegroundRefresh(dashboard.reload, 90000);
  useSectionGuide('home');
  const [expanded, setExpanded] = useState(false);
  const nearby =
    location.state === 'loading'
      ? { state: 'loading' as const }
      : dashboard.nearby;
  const incidents = nearby.state === 'ready' ? nearby.data.incidents : [];
  const map = (full = false) => (
    <InteractiveMap
      key={`${location.center.latitude}:${location.center.longitude}`}
      location={location}
      incidents={incidents}
      expanded={full}
    />
  );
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
          Información de tu zona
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
          today={
            location.state === 'loading'
              ? { state: 'loading' }
              : dashboard.today
          }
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
            onPress={() => setExpanded(true)}
            style={styles.action}
          >
            <Text style={{ color: colors.forestDeep, fontWeight: '700' }}>
              Ampliar
            </Text>
          </Pressable>
        </View>
        {map()}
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
        {nearby.state === 'ready' && nearby.data.total > markerLimit && (
          <Text style={{ color: colors.muted }}>
            Se muestran los {markerLimit} incidentes más cercanos.
          </Text>
        )}
      </View>
      <View style={styles.section}>
        <Text
          accessibilityRole="header"
          style={[styles.heading, { color: colors.text }]}
        >
          Incidentes cercanos
        </Text>
        {nearby.state === 'loading' && (
          <ActivityIndicator color={colors.primary} />
        )}
        {nearby.state === 'error' && (
          <Pressable
            accessibilityRole="button"
            style={styles.action}
            onPress={dashboard.reload}
          >
            <Text style={{ color: colors.forestDeep }}>
              No se pudieron cargar. Reintentar
            </Text>
          </Pressable>
        )}
        {nearby.state === 'ready' && (
          <RecentIncidentsList incidents={incidents} />
        )}
        <Text style={{ color: colors.muted, fontSize: 12 }}>
          Se actualiza automáticamente mientras estás aquí.
        </Text>
      </View>
      <Modal
        visible={expanded}
        animationType="slide"
        onRequestClose={() => setExpanded(false)}
      >
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
          <View style={[styles.modalHeader, { borderColor: colors.border }]}>
            <Text
              accessibilityRole="header"
              style={[styles.heading, { color: colors.text }]}
            >
              Explorar mapa
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => setExpanded(false)}
              style={styles.action}
            >
              <Text style={{ color: colors.forestDeep, fontWeight: '700' }}>
                Cerrar
              </Text>
            </Pressable>
          </View>
          {expanded && map(true)}
        </SafeAreaView>
      </Modal>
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
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    borderBottomWidth: 1,
  },
});
