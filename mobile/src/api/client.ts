import {
  CanceledError,
  create,
  isAxiosError,
  type InternalAxiosRequestConfig,
} from 'axios';
import {
  clearPushRegistration,
  isSession,
  readPushRegistration,
  type Session,
} from '../services/authStorage';
import { useAuthStore } from '../store/useAuthStore';
import { useNotificationStore } from '../store/useNotificationStore';

type SessionRequest = InternalAxiosRequestConfig & {
  sessionEpoch?: number;
  sessionRevision?: number;
  retried?: boolean;
};

const refreshWindowMs = 5 * 60 * 1000;

export function isValidApiBaseUrl(baseURL?: string): baseURL is string {
  if (!baseURL || !/^https?:\/\/[^/]+/i.test(baseURL)) {
    return false;
  }
  const isDev = typeof __DEV__ === 'undefined' ? true : __DEV__;
  if (!isDev) {
    try {
      const parsed = new URL(baseURL);
      const host = parsed.hostname.toLowerCase();
      if (
        parsed.protocol !== 'https:' ||
        host === 'localhost' ||
        host === '127.0.0.1' ||
        host === '10.0.2.2' ||
        host.endsWith('.local')
      ) {
        return false;
      }
    } catch {
      return false;
    }
  }
  return true;
}

export function isTemporaryNetworkError(error: unknown): boolean {
  if (!isAxiosError(error)) return false;
  if (!error.response) return true;
  return error.response.status >= 500 || error.response.status === 429;
}

export const wsUrl = process.env.EXPO_PUBLIC_WS_URL ?? '';
export type ApiResponse<T> = { data: T };
export type Client = { token: () => string; refresh: () => Promise<string> };

export function createApiClient(baseURL?: string) {
  const api = create({ baseURL, timeout: 15000 });
  const auth = create({ baseURL, timeout: 15000 });
  let refreshing: { epoch: number; promise: Promise<void> } | undefined;

  function refresh(epoch: number, session: Session) {
    if (refreshing?.epoch === epoch) return refreshing.promise;

    const promise = auth
      .post<{ data: unknown }>('/auth/refresh', {
        refreshToken: session.tokens.refreshToken,
      })
      .catch(async (error: unknown) => {
        if (
          isAxiosError(error) &&
          [401, 403].includes(error.response?.status ?? 0)
        ) {
          await useAuthStore.getState().expire(epoch);
        }
        throw error;
      })
      .then(async ({ data }) => {
        if (!isSession(data?.data))
          throw new Error('La API devolvió una sesión inválida.');
        if (!(await useAuthStore.getState().replaceTokens(epoch, data.data))) {
          throw new CanceledError('La sesión cambió durante la renovación.');
        }
      })
      .finally(() => {
        if (refreshing?.promise === promise) refreshing = undefined;
      });

    refreshing = { epoch, promise };
    return promise;
  }

  api.interceptors.request.use(async (config: SessionRequest) => {
    if (!baseURL || !/^https?:\/\/[^/]+/i.test(baseURL)) {
      throw new Error(
        'Configura EXPO_PUBLIC_API_URL con la URL base de la API, incluido /api.'
      );
    }
    if (!isValidApiBaseUrl(baseURL)) {
      throw new Error(
        'En producción EXPO_PUBLIC_API_URL debe usar HTTPS remoto.'
      );
    }
    if (
      config.baseURL !== baseURL ||
      /^(?:[a-z][a-z\d+.-]*:|[/\\]{2})/i.test(config.url?.trim() ?? '')
    ) {
      throw new Error('El cliente móvil solo admite rutas de su API.');
    }

    const { session, epoch } = useAuthStore.getState();
    if (config.sessionEpoch !== undefined && config.sessionEpoch !== epoch) {
      throw new CanceledError('La sesión cambió durante la petición.');
    }
    if (!session) return config;

    config.sessionEpoch = epoch;
    if (
      !config.retried &&
      session.expiresAt !== undefined &&
      session.expiresAt - Date.now() <= refreshWindowMs
    ) {
      await refresh(epoch, session);
    }
    const current = useAuthStore.getState();
    if (current.epoch !== epoch || !current.session) {
      throw new CanceledError('La sesión cambió durante la petición.');
    }
    config.sessionRevision = current.revision;
    config.headers.set(
      'Authorization',
      `Bearer ${current.session.tokens.accessToken}`
    );
    return config;
  });

  api.interceptors.response.use(undefined, async (error: unknown) => {
    if (
      !isAxiosError(error) ||
      error.response?.status !== 401 ||
      !error.config
    ) {
      throw error;
    }
    const config: SessionRequest = error.config;
    const { session, epoch, revision } = useAuthStore.getState();
    if (!session || config.sessionEpoch !== epoch || config.retried)
      throw error;

    config.retried = true;
    if (config.sessionRevision === revision) {
      await refresh(epoch, session);
    }
    return api.request(config);
  });

  return api;
}

export const api = createApiClient(process.env.EXPO_PUBLIC_API_URL);

export async function login(email: string, password: string) {
  const { data } = await api.post<ApiResponse<unknown>>('/auth/login', {
    email,
    password,
  });
  if (!isSession(data.data))
    throw new Error('La API devolvió una sesión inválida.');
  await useAuthStore.getState().signIn(data.data);
}

export async function register(input: {
  name: string;
  email: string;
  password: string;
  residenceZone: string;
}) {
  const { data } = await api.post<ApiResponse<unknown>>('/auth/register', {
    ...input,
    requireEmailVerification: true,
  });
  if (
    typeof data.data === 'object' &&
    data.data !== null &&
    'verificationRequired' in data.data &&
    data.data.verificationRequired === true
  )
    return;
  if (!isSession(data.data))
    throw new Error('La API devolvió una sesión inválida.');
  await useAuthStore.getState().signIn(data.data);
}

export async function confirmEmail(email: string, code: string) {
  await api.post('/auth/confirm-email', { email, code });
}

export async function resendEmailCode(email: string) {
  await api.post('/auth/resend-code', { email });
}

export async function logout() {
  const currentSession = useAuthStore.getState().session;
  const accessToken = currentSession?.tokens.accessToken;
  const refreshToken = currentSession?.tokens.refreshToken;
  const registration = await readPushRegistration().catch(() => null);
  const baseURL = process.env.EXPO_PUBLIC_API_URL;

  useNotificationStore.getState().reset();
  await clearPushRegistration().catch(() => undefined);
  await useAuthStore.getState().signOut();

  if (!accessToken || !isValidApiBaseUrl(baseURL)) {
    return;
  }

  try {
    await create({ baseURL, timeout: 4000 }).post(
      '/auth/logout',
      {
        ...(refreshToken ? { refreshToken } : {}),
        ...(registration?.pushToken
          ? { pushToken: registration.pushToken }
          : {}),
        ...(registration?.deviceId ? { deviceId: registration.deviceId } : {}),
      },
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );
  } catch {
    // Best-effort remote revoke/unlink; local session is already terminated.
  }
}
