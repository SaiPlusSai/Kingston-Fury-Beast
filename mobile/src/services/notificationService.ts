import { isCancel } from 'axios';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { isRunningInExpoGo, type EventSubscription } from 'expo';
import {
  AndroidImportance,
  AndroidNotificationVisibility,
  addNotificationReceivedListener,
  addNotificationResponseReceivedListener,
  addPushTokenListener,
  getExpoPushTokenAsync,
  getLastNotificationResponse,
  getLastNotificationResponseAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
  type NotificationResponse,
} from 'expo-notifications';
import { Platform } from 'react-native';
import { api, isTemporaryNetworkError } from '../api/client';
import * as authStorage from './authStorage';
import {
  handleNotificationResponse,
  parseNotificationTarget,
} from './notificationRouter';
import { useAuthStore } from '../store/useAuthStore';
import { useNotificationStore } from '../store/useNotificationStore';
import { useReportUpdates } from '../store/useReportUpdates';
import type { NotificationPermissionState } from '../types/notifications';

export const ANDROID_CHANNELS = {
  REPORT_UPDATES: 'halo-report-updates',
  EMERGENCY_ALERTS: 'halo-emergency-alerts',
  SUPPORT_MESSAGES: 'halo-support-messages',
} as const;

const EXPO_TOKEN_REGEX = /^(ExponentPushToken|ExpoPushToken)\[[^\]]+\]$/;
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const MAX_REGISTER_ATTEMPTS = 3;
const RETRY_DELAYS_MS = [1000, 2000];

let foregroundPolicyConfigured = false;
let channelsConfigured = false;
let permissionPromptedInSession = false;

let activeSubscriptions: EventSubscription[] = [];

function supportsRemotePush(): boolean {
  return Platform.OS !== 'android' || !isRunningInExpoGo();
}

export function maskPushToken(token: string): string {
  if (!token) return '[empty]';
  const bracketIndex = token.indexOf('[');
  if (bracketIndex !== -1) {
    return `${token.slice(0, bracketIndex + 1)}***]`;
  }
  return '[masked-token]';
}

export function resolveEasProjectId(): string | null {
  const fromEnv = process.env.EXPO_PUBLIC_EAS_PROJECT_ID?.trim();
  const fromExpoConfig = Constants.expoConfig?.extra?.eas?.projectId;
  const fromEasConfig = Constants.easConfig?.projectId;
  const candidate =
    (typeof fromEnv === 'string' && fromEnv) ||
    (typeof fromExpoConfig === 'string' && fromExpoConfig) ||
    (typeof fromEasConfig === 'string' && fromEasConfig) ||
    '';

  if (!candidate || !UUID_REGEX.test(candidate)) {
    return null;
  }
  return candidate;
}

export function configureForegroundPresentationPolicy(): void {
  if (foregroundPolicyConfigured) return;

  setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
    }),
  });

  foregroundPolicyConfigured = true;
}

export async function ensureAndroidNotificationChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;

  await setNotificationChannelAsync(ANDROID_CHANNELS.REPORT_UPDATES, {
    name: 'Actualizaciones de Reportes',
    description: 'Cambios de estado y seguimiento de tus reportes urbanos.',
    importance: AndroidImportance.HIGH,
    sound: 'default',
    enableVibrate: true,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#3B82F6',
    lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
    showBadge: true,
  });

  await setNotificationChannelAsync(ANDROID_CHANNELS.EMERGENCY_ALERTS, {
    name: 'Alertas de Emergencia',
    description: 'Alertas críticas de seguridad en tu zona.',
    importance: AndroidImportance.MAX,
    sound: 'default',
    enableVibrate: true,
    vibrationPattern: [0, 400, 200, 400],
    lightColor: '#EF4444',
    lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
    showBadge: true,
  });

  await setNotificationChannelAsync(ANDROID_CHANNELS.SUPPORT_MESSAGES, {
    name: 'Mensajes de Soporte',
    description: 'Respuestas del equipo municipal a tus consultas.',
    importance: AndroidImportance.DEFAULT,
    sound: 'default',
    enableVibrate: true,
    showBadge: true,
  });

  channelsConfigured = true;
}

function normalizePermissionStatus(
  status: string
): NotificationPermissionState {
  if (status === 'granted') return 'granted';
  if (status === 'denied') return 'denied';
  return 'undetermined';
}

export async function getNotificationPermissionStatus(): Promise<{
  granted: boolean;
  status: NotificationPermissionState;
  canAskAgain: boolean;
}> {
  const response = await getPermissionsAsync();
  const status = normalizePermissionStatus(response.status);
  const canAskAgain = response.canAskAgain ?? status !== 'denied';
  useNotificationStore.getState().setPermissionState(status, canAskAgain);
  return {
    granted: status === 'granted',
    status,
    canAskAgain,
  };
}

export async function requestNotificationPermissions(options?: {
  interactivePrompt?: boolean;
}): Promise<{
  granted: boolean;
  status: NotificationPermissionState;
  canAskAgain: boolean;
}> {
  // Always configure Android notification channels BEFORE asking permission on Android 13+
  await ensureAndroidNotificationChannels();

  const existing = await getNotificationPermissionStatus();
  if (existing.granted) {
    return existing;
  }

  if (!existing.canAskAgain) {
    return existing;
  }

  if (!options?.interactivePrompt && permissionPromptedInSession) {
    return existing;
  }

  permissionPromptedInSession = true;
  const requested = await requestPermissionsAsync();
  const status = normalizePermissionStatus(requested.status);
  const canAskAgain = requested.canAskAgain ?? status !== 'denied';
  useNotificationStore.getState().setPermissionState(status, canAskAgain);

  return {
    granted: status === 'granted',
    status,
    canAskAgain,
  };
}

async function sleepWithCancel(
  delayMs: number,
  expectedEpoch: number
): Promise<boolean> {
  await new Promise((resolve) => setTimeout(resolve, delayMs));
  const current = useAuthStore.getState();
  return (
    !current.loading &&
    Boolean(current.session) &&
    current.epoch === expectedEpoch
  );
}

export type PushRegistrationResult = {
  status:
    | 'registered'
    | 'skipped'
    | 'denied'
    | 'unsupported'
    | 'missing-project-id'
    | 'error';
  message?: string;
};

export async function registerPushTokenForCurrentUser(options?: {
  force?: boolean;
  interactivePrompt?: boolean;
}): Promise<PushRegistrationResult> {
  const auth = useAuthStore.getState();
  if (auth.loading || !auth.session) {
    return { status: 'error', message: 'Sesión no autenticada.' };
  }

  if (!supportsRemotePush()) {
    const message =
      'Para probar las notificaciones push en Android, usa una compilación de desarrollo.';
    useNotificationStore.getState().setPushStatus('unsupported', message);
    return { status: 'unsupported', message };
  }

  const capturedEpoch = auth.epoch;
  const userId = auth.session.user.userId;
  useNotificationStore.getState().setPushStatus('registering');

  try {
    await ensureAndroidNotificationChannels();
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : 'No se pudieron crear los canales de notificación.';
    useNotificationStore.getState().setPushStatus('error', message);
    return { status: 'error', message };
  }

  const permissions = await requestNotificationPermissions({
    interactivePrompt: options?.interactivePrompt,
  });
  if (!permissions.granted) {
    useNotificationStore
      .getState()
      .setPushStatus(
        'denied',
        'Permiso de notificaciones denegado. Puedes activarlo en los ajustes.'
      );
    return { status: 'denied' };
  }

  if (!Device.isDevice) {
    useNotificationStore
      .getState()
      .setPushStatus(
        'unsupported',
        'Las notificaciones push remotas requieren un dispositivo físico Android/iOS.'
      );
    return { status: 'unsupported' };
  }

  const projectId = resolveEasProjectId();
  if (!projectId) {
    useNotificationStore
      .getState()
      .setPushStatus(
        'missing-project-id',
        'Falta configurar EXPO_PUBLIC_EAS_PROJECT_ID o extra.eas.projectId en app.json.'
      );
    return { status: 'missing-project-id' };
  }

  let expoToken: string;
  try {
    const tokenResponse = await getExpoPushTokenAsync({
      projectId,
    });
    expoToken = tokenResponse.data?.trim() ?? '';
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : 'No se pudo obtener el ExpoPushToken.';
    useNotificationStore.getState().setPushStatus('error', message);
    return { status: 'error', message };
  }

  if (!EXPO_TOKEN_REGEX.test(expoToken)) {
    useNotificationStore
      .getState()
      .setPushStatus('error', 'Formato de ExpoPushToken inválido.');
    return { status: 'error', message: 'Token push inválido.' };
  }

  const platform = Platform.OS === 'ios' ? 'ios' : 'android';
  const deviceId = await authStorage.getOrCreateDeviceId();
  const previous = await authStorage.readPushRegistration();

  if (
    !options?.force &&
    previous &&
    previous.userId === userId &&
    previous.pushToken === expoToken &&
    previous.platform === platform &&
    previous.deviceId === deviceId
  ) {
    useNotificationStore.getState().setPushStatus('registered');
    return { status: 'skipped' };
  }

  for (let attempt = 0; attempt < MAX_REGISTER_ATTEMPTS; attempt += 1) {
    const latestAuth = useAuthStore.getState();
    if (
      latestAuth.loading ||
      !latestAuth.session ||
      latestAuth.epoch !== capturedEpoch ||
      latestAuth.session.user.userId !== userId
    ) {
      return {
        status: 'error',
        message: 'Registro cancelado por cambio de sesión.',
      };
    }

    try {
      await api.post('/users/push-token', {
        pushToken: expoToken,
        platform,
        deviceId,
      });

      const postAuth = useAuthStore.getState();
      if (
        postAuth.loading ||
        !postAuth.session ||
        postAuth.epoch !== capturedEpoch ||
        postAuth.session.user.userId !== userId
      ) {
        return {
          status: 'error',
          message: 'Sesión cerrada durante el registro.',
        };
      }

      await authStorage.savePushRegistration({
        userId,
        pushToken: expoToken,
        platform,
        deviceId,
        updatedAt: new Date().toISOString(),
      });

      useNotificationStore.getState().setPushStatus('registered');
      return { status: 'registered' };
    } catch (error) {
      if (isCancel(error)) {
        return { status: 'error', message: 'Registro cancelado.' };
      }

      const canRetry =
        isTemporaryNetworkError(error) && attempt < MAX_REGISTER_ATTEMPTS - 1;
      if (!canRetry) {
        const message =
          error instanceof Error
            ? error.message
            : 'Error al registrar push token en el servidor.';
        useNotificationStore.getState().setPushStatus('error', message);
        return { status: 'error', message };
      }

      const shouldContinue = await sleepWithCancel(
        RETRY_DELAYS_MS[attempt] ?? 2000,
        capturedEpoch
      );
      if (!shouldContinue) {
        return {
          status: 'error',
          message: 'Sesión cerrada durante reintento.',
        };
      }
    }
  }

  return { status: 'error' };
}

export async function unregisterCurrentPushToken(): Promise<void> {
  const registration = await authStorage.readPushRegistration();
  if (!registration) return;

  try {
    await api.delete('/users/push-token', {
      data: {
        pushToken: registration.pushToken,
        deviceId: registration.deviceId,
      },
    });
  } finally {
    await authStorage.clearPushRegistration();
  }
}

function readColdStartNotificationResponse(): Promise<NotificationResponse | null> {
  if (typeof getLastNotificationResponse === 'function') {
    return Promise.resolve(getLastNotificationResponse());
  }
  if (typeof getLastNotificationResponseAsync === 'function') {
    return getLastNotificationResponseAsync();
  }
  return Promise.resolve(null);
}

export function attachNotificationListeners(): () => void {
  detachNotificationListeners();
  configureForegroundPresentationPolicy();

  const receivedSubscription = addNotificationReceivedListener(
    (notification) => {
      const content = notification.request?.content;
      if (
        content?.data?.event === 'REPORT_STATUS_UPDATED' ||
        content?.data?.event === 'REPORT_CREATED'
      ) {
        useReportUpdates.getState().notify();
      }
      const title =
        typeof content?.title === 'string' && content.title.trim()
          ? content.title
          : 'Notificación de HALO';
      const body =
        typeof content?.body === 'string' && content.body.trim()
          ? content.body
          : 'Tienes una actualización reciente.';
      const target = parseNotificationTarget(content?.data);

      useNotificationStore.getState().showBanner({
        id: notification.request?.identifier || String(Date.now()),
        title,
        body,
        target,
        receivedAt: Date.now(),
      });
    }
  );

  const responseSubscription = addNotificationResponseReceivedListener(
    (response) => {
      handleNotificationResponse(response);
    }
  );

  activeSubscriptions = [receivedSubscription, responseSubscription];

  if (supportsRemotePush()) {
    const tokenSubscription = addPushTokenListener(() => {
      const { loading, session } = useAuthStore.getState();
      if (loading || !session) return;
      void registerPushTokenForCurrentUser({ force: true }).catch(
        () => undefined
      );
    });
    activeSubscriptions.push(tokenSubscription);
  }

  void readColdStartNotificationResponse()
    .then((lastResponse) => {
      if (lastResponse) {
        handleNotificationResponse(lastResponse);
      }
    })
    .catch(() => undefined);

  return detachNotificationListeners;
}

export function detachNotificationListeners(): void {
  for (const sub of activeSubscriptions) {
    try {
      sub.remove();
    } catch {
      // Ignore already detached listener
    }
  }
  activeSubscriptions = [];
}

export function getNotificationServiceDiagnostics(): {
  channelsConfigured: boolean;
  foregroundPolicyConfigured: boolean;
  activeListenersCount: number;
} {
  return {
    channelsConfigured,
    foregroundPolicyConfigured,
    activeListenersCount: activeSubscriptions.length,
  };
}

export function resetNotificationServiceForTests(): void {
  detachNotificationListeners();
  foregroundPolicyConfigured = false;
  channelsConfigured = false;
  permissionPromptedInSession = false;
}
