import React, { useEffect, useState } from 'react';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { MainTabParamList } from '../types/navigation';
import { useGlassInset } from '../navigation/GlassInsetContext';
import { useGuideMenu, useSectionGuide } from '../guidance/GuideProvider';
import { useHaloStyles, type ThemeColors, type ThemeUI } from '../theme';
import {
  ActivityIndicator,
  AppState,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Location from 'expo-location';
import { api, logout, type ApiResponse } from '../api/client';
import type { Session } from '../services/authStorage';
import { registerPushTokenForCurrentUser } from '../services/notificationService';
import { useAuthStore } from '../store/useAuthStore';
import { useNotificationStore } from '../store/useNotificationStore';
import type { PaginatedReports } from '../types/report';
import { saveThemePreference } from '../services/themePreference';
import type { ThemeMode } from '../store/useThemeStore';

const permissionLabels = {
  undetermined: 'Sin solicitar',
  granted: 'Permitido',
  denied: 'Denegado',
};
const pushLabels = {
  idle: 'Sin sincronizar',
  registering: 'Sincronizando…',
  registered: 'Activo',
  denied: 'Permiso denegado',
  unsupported: 'No disponible en este entorno',
  'missing-project-id': 'Configuración incompleta',
  error: 'Error de sincronización',
};

export function ProfileScreen(_props?: Partial<BottomTabScreenProps<MainTabParamList, 'Profile'>>) {
  const { styles, colors, ui, mode } = useHaloStyles(makeStyles);
  const glassInset = useGlassInset();
  const openGuide = useGuideMenu();
  useSectionGuide('profile');

  const user = useAuthStore((state) => state.session?.user);
  const updateUser = useAuthStore((state) => state.updateUser);

  const permissionStatus = useNotificationStore(
    (state) => state.permissionStatus
  );
  const pushStatus = useNotificationStore((state) => state.pushStatus);
  const pushStatusDetail = useNotificationStore(
    (state) => state.pushStatusDetail
  );

  const [nameDraft, setNameDraft] = useState<string>();
  const [phoneDraft, setPhoneDraft] = useState<string>();
  const [saving, setSaving] = useState(false);
  const [closing, setClosing] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [stats, setStats] = useState<{
    total: number;
    resolved: number;
  } | null>(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);
  const [locationPermission, setLocationPermission] = useState<
    keyof typeof permissionLabels | 'unavailable'
  >('unavailable');

  useEffect(() => {
    let active = true;
    const refreshPermission = () => {
      void Location.getForegroundPermissionsAsync().then(
        (permission) => {
          if (active) setLocationPermission(permission.status);
        },
        () => {
          if (active) setLocationPermission('unavailable');
        }
      );
    };
    refreshPermission();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshPermission();
    });
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  async function configureLocation() {
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      setLocationPermission(permission.status);
      if (!permission.granted && !permission.canAskAgain)
        await Linking.openSettings();
    } catch {
      setFeedback('No se pudo consultar el permiso de ubicación.');
    }
  }

  async function changeTheme(next: ThemeMode) {
    try {
      await saveThemePreference(next);
    } catch {
      setFeedback('No se pudo guardar la apariencia.');
    }
  }
  const name = nameDraft ?? user?.name ?? '';
  const phone = phoneDraft ?? user?.phone ?? '';

  useEffect(() => {
    let active = true;
    void api
      .get<ApiResponse<Session['user']>>('/auth/me')
      .then(({ data }) => {
        if (active && data?.data?.userId) {
          return updateUser(data.data);
        }
        return undefined;
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [updateUser]);

  useEffect(() => {
    if (!user?.userId) return;
    const controller = new AbortController();
    void Promise.all([
      api.get<ApiResponse<PaginatedReports>>('/reports', {
        params: { limit: 1 },
        signal: controller.signal,
      }),
      api.get<ApiResponse<PaginatedReports>>('/reports', {
        params: { limit: 1, status: 'resolved' },
        signal: controller.signal,
      }),
    ])
      .then(([all, resolved]) => {
        if (!controller.signal.aborted)
          setStats({
            total: all.data.data.pagination.total,
            resolved: resolved.data.data.pagination.total,
          });
      })
      .catch(() => {
        if (!controller.signal.aborted) setStats(null);
      });
    return () => controller.abort();
  }, [user?.userId]);

  async function handleChangePassword() {
    if (
      changingPassword ||
      !currentPassword ||
      newPassword.length < 8 ||
      newPassword !== confirmPassword
    )
      return;
    setChangingPassword(true);
    setFeedback('');
    try {
      const response = await api.put(
        '/auth/password',
        { currentPassword, newPassword },
        {
          validateStatus: (status) => status < 500,
        }
      );
      if (response.status >= 400) throw new Error('Password rejected');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setFeedback('Contraseña actualizada.');
    } catch {
      setFeedback(
        'No se pudo cambiar la contraseña. Revisa la contraseña actual y los requisitos.'
      );
    } finally {
      setChangingPassword(false);
    }
  }

  async function handleSaveProfile() {
    if (saving || name.trim().length < 2) return;
    setSaving(true);
    setFeedback('');
    try {
      const { data } = await api.put<ApiResponse<Session['user']>>('/auth/me', {
        name: name.trim(),
        phone: phone.trim() || null,
      });
      if (data?.data) {
        await updateUser(data.data);
        setNameDraft(undefined);
        setPhoneDraft(undefined);
      }
      setFeedback('Perfil actualizado.');
    } catch {
      setFeedback('No se pudo actualizar el perfil.');
    } finally {
      setSaving(false);
    }
  }

  async function handleSyncPush() {
    setFeedback('');
    const result = await registerPushTokenForCurrentUser({
      force: true,
      interactivePrompt: true,
    });
    if (result.status === 'registered' || result.status === 'skipped') {
      setFeedback('Notificaciones push sincronizadas.');
    } else if (result.status === 'denied') {
      setFeedback(
        'Permiso denegado. Habilita notificaciones en los ajustes del sistema.'
      );
    } else if (result.message) {
      setFeedback(result.message);
    }
  }

  async function handleLogout() {
    if (closing) return;
    setClosing(true);
    try {
      await logout();
    } finally {
      setClosing(false);
    }
  }

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={[
        styles.container,
        glassInset > 0 && { paddingBottom: glassInset + 12 },
      ]}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.identity}>
        <View style={styles.identityCopy}>
          <Text style={styles.identityLabel}>Perfil ciudadano</Text>
          <Text accessibilityRole="header" style={styles.identityName}>
            {user?.name ?? 'Mi perfil'}
          </Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text accessibilityRole="header" style={ui.section}>
          Mis estadísticas
        </Text>
        <Text style={styles.meta}>
          {stats
            ? `Reportes enviados: ${stats.total} · Resueltos: ${stats.resolved}`
            : 'Estadísticas no disponibles.'}
        </Text>
      </View>

      <View style={styles.card}>
        <Text accessibilityRole="header" style={ui.section}>
          Cambiar contraseña
        </Text>
        <TextInput
          accessibilityLabel="Contraseña actual"
          placeholder="Contraseña actual"
          placeholderTextColor={colors.muted}
          secureTextEntry
          autoComplete="current-password"
          value={currentPassword}
          onChangeText={setCurrentPassword}
          style={styles.input}
        />
        <TextInput
          accessibilityLabel="Nueva contraseña"
          placeholder="Nueva contraseña"
          placeholderTextColor={colors.muted}
          secureTextEntry
          autoComplete="new-password"
          value={newPassword}
          onChangeText={setNewPassword}
          maxLength={128}
          style={styles.input}
        />
        <TextInput
          accessibilityLabel="Confirmar contraseña"
          placeholder="Confirmar contraseña"
          placeholderTextColor={colors.muted}
          secureTextEntry
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          maxLength={128}
          style={styles.input}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Actualizar contraseña"
          disabled={
            changingPassword ||
            !currentPassword ||
            newPassword.length < 8 ||
            newPassword !== confirmPassword
          }
          onPress={() => {
            void handleChangePassword();
          }}
          style={styles.primaryBtn}
        >
          <Text style={styles.primaryBtnText}>
            {changingPassword ? 'Actualizando…' : 'Actualizar contraseña'}
          </Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text accessibilityRole="header" style={ui.section}>
          Datos personales
        </Text>
        <Text style={styles.label}>Nombre</Text>
        <TextInput
          accessibilityLabel="Nombre"
          value={name}
          onChangeText={setNameDraft}
          style={styles.input}
          editable={!saving}
        />

        <Text style={styles.label}>Correo</Text>
        <Text style={styles.readonly}>
          {user?.email ?? 'Sincronizando correo…'}
        </Text>

        <Text style={styles.label}>Teléfono</Text>
        <TextInput
          accessibilityLabel="Teléfono"
          value={phone}
          onChangeText={setPhoneDraft}
          keyboardType="phone-pad"
          placeholder="Opcional"
          placeholderTextColor={colors.muted}
          style={styles.input}
          editable={!saving}
        />

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Guardar cambios del perfil"
          disabled={saving || name.trim().length < 2}
          onPress={() => {
            void handleSaveProfile();
          }}
          style={[
            styles.primaryBtn,
            (saving || name.trim().length < 2) && styles.disabled,
          ]}
        >
          {saving ? (
            <ActivityIndicator color={colors.surface} />
          ) : (
            <Text style={styles.primaryBtnText}>Guardar cambios</Text>
          )}
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text accessibilityRole="header" style={ui.section}>
          Notificaciones
        </Text>
        <Text style={styles.meta}>
          {pushLabels[pushStatus]} · Permiso:{' '}
          {permissionLabels[permissionStatus]}
        </Text>
        {!!pushStatusDetail && (
          <Text style={styles.detail}>{pushStatusDetail}</Text>
        )}
        <View style={styles.row}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Sincronizar notificaciones push"
            onPress={() => {
              void handleSyncPush();
            }}
            style={styles.secondaryBtn}
          >
            <Text style={styles.secondaryBtnText}>Sincronizar</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Abrir ajustes del sistema"
            onPress={() => {
              void Linking.openSettings().catch(() => undefined);
            }}
            style={styles.secondaryBtn}
          >
            <Text style={styles.secondaryBtnText}>Ajustes</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.card}>
        <Text accessibilityRole="header" style={ui.section}>
          Ubicación
        </Text>
        <Text style={styles.meta}>
          Permiso en primer plano:{' '}
          {locationPermission === 'unavailable'
            ? 'No disponible'
            : permissionLabels[locationPermission]}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Configurar ubicación"
          style={styles.secondaryBtn}
          onPress={() => {
            void configureLocation();
          }}
        >
          <Text style={styles.secondaryBtnText}>Configurar ubicación</Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text accessibilityRole="header" style={ui.section}>
          Apariencia
        </Text>
        <View style={styles.row}>
          {(['light', 'dark'] as const).map((option) => (
            <Pressable
              key={option}
              accessibilityRole="button"
              accessibilityState={{ selected: mode === option }}
              onPress={() => {
                void changeTheme(option);
              }}
              style={styles.secondaryBtn}
            >
              <Text style={styles.secondaryBtnText}>
                {option === 'light' ? 'Claro' : 'Oscuro'}
                {mode === option ? ' ✓' : ''}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <Pressable accessibilityRole="button" onPress={() => openGuide?.('menu')} style={styles.secondaryBtn}>
        <Text style={styles.secondaryBtnText}>Guía de uso</Text>
      </Pressable>

      {!!feedback && (
        <Text accessibilityLiveRegion="polite" style={styles.feedback}>
          {feedback}
        </Text>
      )}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Cerrar sesión"
        disabled={closing}
        onPress={() => {
          void handleLogout();
        }}
        style={({ pressed }) => [
          styles.logoutBtn,
          mode === 'dark' && styles.logoutBtnDark,
          pressed && styles.logoutPressed,
          closing && styles.disabled,
        ]}
      >
        <Text
          style={[
            styles.logoutBtnText,
            mode === 'dark' && styles.logoutBtnTextDark,
          ]}
        >
          {closing ? 'Cerrando sesión…' : 'Cerrar sesión'}
        </Text>
      </Pressable>
    </ScrollView>
  );
}

function makeStyles(colors: ThemeColors, ui: ThemeUI) {
  return StyleSheet.create({
    scroll: { flex: 1, backgroundColor: colors.background },
    container: {
      padding: 16,
      paddingBottom: 28,
      gap: 14,
      width: '100%',
      maxWidth: 660,
      alignSelf: 'center',
    },
    identity: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 13,
      paddingVertical: 10,
    },
    identityCopy: { flex: 1 },
    identityLabel: { color: colors.secondary, fontSize: 15 },
    identityName: {
      color: colors.text,
      fontSize: 30,
      fontWeight: '800',
      letterSpacing: -0.4,
    },
    avatar: {
      width: 52,
      height: 52,
      borderRadius: 17,
      backgroundColor: colors.brandSurfaceDeep,
      alignItems: 'center',
      justifyContent: 'center',
    },
    card: {
      borderTopWidth: 1,
      borderColor: colors.border,
      paddingVertical: 16,
      gap: 10,
    },
    label: { color: colors.muted, fontSize: 12, fontWeight: '600' },
    readonly: {
      color: colors.secondary,
      fontSize: 14,
      paddingVertical: 6,
    },
    input: ui.input,
    meta: { color: colors.forest, fontSize: 13, fontWeight: '600' },
    detail: { color: colors.muted, fontSize: 12, lineHeight: 18 },
    row: { flexDirection: 'row', gap: 10, marginTop: 4 },
    primaryBtn: {
      backgroundColor: colors.brandSurface,
      borderRadius: 10,
      paddingVertical: 11,
      alignItems: 'center',
      marginTop: 4,
    },
    primaryBtnText: { color: colors.onForest, fontWeight: '700' },
    secondaryBtn: {
      flex: 1,
      backgroundColor: colors.background,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 10,
      paddingVertical: 10,
      alignItems: 'center',
    },
    secondaryBtnText: {
      color: colors.forestDeep,
      fontWeight: '600',
      fontSize: 13,
    },
    feedback: {
      color: colors.forest,
      fontSize: 13,
      textAlign: 'center',
      fontWeight: '600',
    },
    logoutBtn: {
      backgroundColor: colors.dangerTint,
      borderColor: colors.danger,
      borderWidth: 1,
      borderRadius: 10,
      paddingVertical: 12,
      alignItems: 'center',
    },
    logoutBtnDark: {
      backgroundColor: '#B63D49',
      borderColor: '#B63D49',
    },
    logoutBtnText: { color: colors.danger, fontWeight: '700' },
    logoutBtnTextDark: { color: '#FFFFFF' },
    logoutPressed: { opacity: 0.8 },
    disabled: { opacity: 0.55 },
  });
}
