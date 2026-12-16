import React, { useEffect, useState } from 'react';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { api, logout, type ApiResponse } from '../api/client';
import type { Session } from '../services/authStorage';
import { registerPushTokenForCurrentUser } from '../services/notificationService';
import { useAuthStore } from '../store/useAuthStore';
import { useNotificationStore } from '../store/useNotificationStore';
import type { MainTabParamList } from '../types/navigation';

export function ProfileScreen(
  _props: BottomTabScreenProps<MainTabParamList, 'Profile'>
) {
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
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <Text accessibilityRole="header" style={styles.title}>
        Perfil ciudadano
      </Text>

      <View style={styles.card}>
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
          placeholderTextColor="#94A3B8"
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
            <ActivityIndicator color="#0F172A" />
          ) : (
            <Text style={styles.primaryBtnText}>Guardar cambios</Text>
          )}
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Notificaciones Push</Text>
        <Text style={styles.meta}>
          Permiso del sistema: {permissionStatus} · Estado: {pushStatus}
        </Text>
        {!!pushStatusDetail && (
          <Text style={styles.detail}>{pushStatusDetail}</Text>
        )}
        <Text style={styles.detail}>
          Nota Android: Algunos fabricantes restringen notificaciones en segundo
          plano por ahorro de batería o tras cierre forzado. Si notas retrasos,
          revisa la optimización de batería de HALO Mobile en Ajustes del
          sistema.
        </Text>
        <View style={styles.row}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Sincronizar notificaciones push"
            onPress={() => {
              void handleSyncPush();
            }}
            style={styles.secondaryBtn}
          >
            <Text style={styles.secondaryBtnText}>Sincronizar Push</Text>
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
        style={[styles.logoutBtn, closing && styles.disabled]}
      >
        <Text style={styles.logoutBtnText}>
          {closing ? 'Cerrando sesión…' : 'Cerrar sesión'}
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: '#0F172A' },
  container: { padding: 16, gap: 14 },
  title: { color: '#F8FAFC', fontSize: 22, fontWeight: '800' },
  card: {
    backgroundColor: '#1E293B',
    borderColor: '#334155',
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    gap: 8,
  },
  sectionTitle: {
    color: '#F8FAFC',
    fontSize: 16,
    fontWeight: '700',
  },
  label: { color: '#94A3B8', fontSize: 12, fontWeight: '600' },
  readonly: {
    color: '#CBD5E1',
    fontSize: 14,
    paddingVertical: 6,
  },
  input: {
    color: '#F8FAFC',
    backgroundColor: '#0F172A',
    borderColor: '#334155',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  meta: { color: '#7DD3FC', fontSize: 13, fontWeight: '600' },
  detail: { color: '#94A3B8', fontSize: 12, lineHeight: 18 },
  row: { flexDirection: 'row', gap: 10, marginTop: 4 },
  primaryBtn: {
    backgroundColor: '#38BDF8',
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
    marginTop: 4,
  },
  primaryBtnText: { color: '#0F172A', fontWeight: '700' },
  secondaryBtn: {
    flex: 1,
    backgroundColor: '#0F172A',
    borderColor: '#334155',
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  secondaryBtnText: { color: '#E2E8F0', fontWeight: '600', fontSize: 13 },
  feedback: {
    color: '#A7F3D0',
    fontSize: 13,
    textAlign: 'center',
    fontWeight: '600',
  },
  logoutBtn: {
    backgroundColor: '#7F1D1D',
    borderColor: '#DC2626',
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  logoutBtnText: { color: '#FECACA', fontWeight: '700' },
  disabled: { opacity: 0.55 },
});
