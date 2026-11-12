import axios, { type AxiosInstance } from 'axios';
import { randomUUID } from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

export const wsUrl =
  process.env.EXPO_PUBLIC_WS_URL ??
  'wss://xqhdoxr886.execute-api.us-east-1.amazonaws.com/dev';
const baseURL =
  process.env.EXPO_PUBLIC_API_URL ??
  'https://1xh998qzp6.execute-api.us-east-1.amazonaws.com/api';
const auth = axios.create({ baseURL, timeout: 20000 });
const sessionKey = 'halo.mobile.session';

export type Session = {
  user: { userId: string; name: string };
  tokens: { accessToken: string; refreshToken: string };
};

export type ApiResponse<T> = { data: T };

type SessionIndex = { id: string; count: number };
const chunkKey = (id: string, index: number) =>
  sessionKey + '.' + id + '.' + index;

async function getSessionIndex(): Promise<SessionIndex | null> {
  const value = await SecureStore.getItemAsync(sessionKey);
  return value ? JSON.parse(value) : null;
}

function deleteChunks({ id, count }: SessionIndex) {
  return Promise.all(
    Array.from({ length: count }, (_, index) =>
      SecureStore.deleteItemAsync(chunkKey(id, index))
    )
  );
}

async function saveSession(session: Session) {
  const previous = await getSessionIndex();
  const id = randomUUID();
  const chunks =
    encodeURIComponent(JSON.stringify(session)).match(/.{1,480}/g) ?? [];
  const next = { id, count: chunks.length };
  try {
    for (const [index, chunk] of chunks.entries()) {
      await SecureStore.setItemAsync(chunkKey(id, index), chunk);
    }
    await SecureStore.setItemAsync(sessionKey, JSON.stringify(next));
  } catch (error) {
    await deleteChunks(next).catch(() => undefined);
    throw error;
  }
  if (previous) await deleteChunks(previous).catch(() => undefined);
}

export async function login(email: string, password: string) {
  const { data } = await auth.post<ApiResponse<Session>>('/auth/login', {
    email,
    password,
  });
  await saveSession(data.data);
  return data.data;
}

export async function restoreSession(): Promise<Session | null> {
  const saved = await getSessionIndex();
  if (!saved) return null;
  const chunks = await Promise.all(
    Array.from({ length: saved.count }, (_, index) =>
      SecureStore.getItemAsync(chunkKey(saved.id, index))
    )
  );
  if (chunks.some((chunk) => chunk === null)) return null;
  return JSON.parse(decodeURIComponent(chunks.join('')));
}

async function clearSession() {
  const saved = await getSessionIndex();
  await SecureStore.deleteItemAsync(sessionKey);
  if (saved) await deleteChunks(saved).catch(() => undefined);
}

export function createClient(session: Session) {
  let accessToken = session.tokens.accessToken;
  let refreshToken = session.tokens.refreshToken;
  let refreshing: Promise<string> | undefined;
  let active = true;
  const api: AxiosInstance = axios.create({ baseURL, timeout: 20000 });
  api.interceptors.request.use((config) => {
    if (!active) throw new axios.CanceledError();
    config.headers.Authorization = 'Bearer ' + accessToken;
    return config;
  });
  const refresh = () => {
    if (!active) return Promise.reject(new axios.CanceledError());
    if (!refreshing) {
      refreshing = auth
        .post<ApiResponse<Session>>('/auth/refresh', { refreshToken })
        .then(async ({ data }) => {
          if (!active || data.data.user.userId !== session.user.userId) {
            throw new axios.CanceledError();
          }
          accessToken = data.data.tokens.accessToken;
          refreshToken = data.data.tokens.refreshToken ?? refreshToken;
          await saveSession({
            ...session,
            tokens: { accessToken, refreshToken },
          });
          return accessToken;
        })
        .finally(() => {
          refreshing = undefined;
        });
    }
    return refreshing;
  };
  api.interceptors.response.use(undefined, async (error: unknown) => {
    if (
      !axios.isAxiosError(error) ||
      error.response?.status !== 401 ||
      !error.config ||
      !active
    ) {
      throw error;
    }
    const config = error.config;
    if (config.headers['X-Halo-Retry']) throw error;
    if (config.headers.Authorization === 'Bearer ' + accessToken)
      await refresh();
    config.headers['X-Halo-Retry'] = '1';
    return api.request(config);
  });
  return {
    api,
    token: () => accessToken,
    refresh,
    async close() {
      active = false;
      await refreshing?.catch(() => undefined);
      await clearSession();
    },
  };
}

export type Client = ReturnType<typeof createClient>;
