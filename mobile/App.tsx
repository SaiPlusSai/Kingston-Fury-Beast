import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AppState,
  Button,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  StatusBar as NativeStatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import {
  createClient,
  login,
  restoreSession,
  type Session,
} from './src/api/client';
import { useNetworkStatus } from './src/hooks/useNetworkStatus';
import { ChatScreen } from './src/screens/ChatScreen';
import { CreateReportScreen } from './src/screens/CreateReportScreen';
import type { Evidence } from './src/services/mediaService';
import {
  createOfflineSync,
  type ReportInput,
  type SyncProgress,
} from './src/services/offlineSyncService';
import { useChatStore } from './src/store/useChatStore';

function CitizenApp({
  session,
  onLogout,
}: {
  session: Session;
  onLogout: () => void;
}) {
  const [tab, setTab] = useState<'report' | 'chat'>('report');
  const [pending, setPending] = useState(0);
  const [progress, setProgress] = useState<SyncProgress | null>(null);
  const [feedback, setFeedback] = useState('');
  const [closing, setClosing] = useState(false);
  const [foreground, setForeground] = useState(true);
  const syncController = useRef<AbortController | null>(null);
  const online = useNetworkStatus();
  const client = useMemo(() => createClient(session), [session]);
  const syncService = useMemo(
    () => createOfflineSync(session.user.userId, client.api),
    [client, session]
  );

  const refreshCount = useCallback(async () => {
    setPending(await syncService.count());
  }, [syncService]);

  const sync = useCallback(
    (signal: AbortSignal) => {
      if (signal.aborted) return;
      void syncService
        .sync(
          signal,
          (value) => {
            if (!signal.aborted) setProgress(value);
          },
          (_count, reportId) => {
            if (!signal.aborted) setFeedback('Reporte enviado · ' + reportId);
          }
        )
        .catch(() => {
          if (!signal.aborted)
            setFeedback(
              'La sincronización se interrumpió. El reporte sigue guardado.'
            );
        })
        .finally(() => {
          if (signal.aborted) return;
          setProgress(null);
          void refreshCount().catch(() =>
            setFeedback('No se pudo consultar la cola de reportes.')
          );
        });
    },
    [refreshCount, syncService]
  );

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) =>
      setForeground(next === 'active')
    );
    return () => subscription.remove();
  }, []);
  useEffect(() => {
    void refreshCount().catch(() =>
      setFeedback('No se pudo consultar la cola de reportes.')
    );
  }, [refreshCount]);
  useEffect(() => {
    if (!online || !foreground || closing) return;
    const controller = new AbortController();
    syncController.current = controller;
    sync(controller.signal);
    const timer = setInterval(() => sync(controller.signal), 30000);
    return () => {
      clearInterval(timer);
      controller.abort();
      syncController.current = null;
      setProgress(null);
    };
  }, [closing, foreground, online, sync]);

  async function submit(report: ReportInput, photos: Evidence[]) {
    await syncService.queue(report, photos);
    setFeedback('Reporte guardado. Se enviará automáticamente al sincronizar.');
    void refreshCount().catch(() => undefined);
    if (syncController.current) sync(syncController.current.signal);
  }

  async function logout() {
    if (closing) return;
    setClosing(true);
    syncController.current?.abort();
    try {
      await client.close();
      useChatStore.getState().reset();
      onLogout();
    } catch {
      setFeedback('No se pudo cerrar la sesión. Inténtalo de nuevo.');
      setClosing(false);
    }
  }

  return (
    <View style={styles.fill}>
      <View style={styles.header}>
        <Text style={styles.title}>HALO</Text>
        <Button
          title="Cerrar sesión"
          disabled={closing}
          onPress={() => {
            void logout();
          }}
        />
      </View>
      <View style={styles.tabs}>
        <Button
          title="Reporte"
          color={tab === 'report' ? '#0369a1' : '#364960'}
          onPress={() => setTab('report')}
        />
        <Button
          title="Chat"
          color={tab === 'chat' ? '#0369a1' : '#364960'}
          onPress={() => setTab('chat')}
        />
      </View>
      <View style={tab === 'report' ? styles.fill : styles.hidden}>
        <CreateReportScreen
          online={online}
          pending={pending}
          progress={progress}
          feedback={feedback}
          onSubmit={submit}
          onRetry={() => {
            if (syncController.current) sync(syncController.current.signal);
          }}
        />
      </View>
      {tab === 'chat' && (
        <ChatScreen client={client} online={online && !closing} />
      )}
    </View>
  );
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [restoring, setRestoring] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    void restoreSession()
      .then(setSession)
      .catch(() => {
        setError('No se pudo recuperar la sesión.');
      })
      .finally(() => setRestoring(false));
  }, []);

  async function signIn() {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      setSession(await login(email.trim(), password));
      setPassword('');
    } catch {
      setError(
        'No se pudo iniciar sesión. Verifica tus credenciales y la conexión.'
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" />
      <KeyboardAvoidingView
        style={styles.fill}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {restoring ? (
          <Text style={styles.title}>Cargando HALO…</Text>
        ) : session ? (
          <CitizenApp session={session} onLogout={() => setSession(null)} />
        ) : (
          <View style={styles.login}>
            <Text accessibilityRole="header" style={styles.title}>
              HALO Mobile
            </Text>
            <TextInput
              autoCapitalize="none"
              keyboardType="email-address"
              accessibilityLabel="Correo electrónico"
              placeholder="Correo electrónico"
              placeholderTextColor="#a3b6cc"
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              editable={!busy}
            />
            <TextInput
              secureTextEntry
              accessibilityLabel="Contraseña"
              placeholder="Contraseña"
              placeholderTextColor="#a3b6cc"
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              editable={!busy}
            />
            <Button
              title={busy ? 'Ingresando…' : 'Iniciar sesión'}
              disabled={busy || !email.trim() || !password}
              onPress={() => {
                void signIn();
              }}
            />
            {!!error && (
              <Text accessibilityRole="alert" style={styles.error}>
                {error}
              </Text>
            )}
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#0f172a',
    paddingTop: Platform.OS === 'android' ? NativeStatusBar.currentHeight : 0,
  },
  fill: { flex: 1 },
  hidden: { display: 'none' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
  },
  tabs: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 12,
    paddingBottom: 8,
  },
  title: { color: '#91dafa', fontSize: 25, fontWeight: '700' },
  login: { flex: 1, justifyContent: 'center', padding: 24, gap: 12 },
  input: {
    color: '#f0f6ff',
    backgroundColor: '#203149',
    minHeight: 44,
    borderRadius: 8,
    padding: 10,
  },
  error: { color: '#fca5a5' },
});
