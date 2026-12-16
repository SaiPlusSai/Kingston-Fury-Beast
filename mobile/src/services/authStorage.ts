import { randomUUID } from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

export type Session = {
  user: {
    userId: string;
    name: string;
    email?: string;
    phone?: string | null;
    role?: string;
    trustScore?: number;
  };
  tokens: {
    accessToken: string;
    refreshToken: string;
    expiresIn?: number | string;
  };
  expiresAt?: number;
};

export type PushRegistration = {
  userId: string;
  pushToken: string;
  platform: string;
  deviceId: string;
  updatedAt: string;
};

const sessionKey = 'halo.mobile.session';
const deviceIdKey = 'halo.mobile.deviceId';
const pushRegistrationKey = 'halo.mobile.pushRegistration';
const maxChunks = 128;
type SessionIndex = { id: string; count: number };

export function isSession(value: unknown): value is Session {
  if (!value || typeof value !== 'object') return false;
  const { user, tokens, expiresAt } = value as Partial<Session>;
  return (
    typeof user?.userId === 'string' &&
    !!user.userId &&
    typeof user.name === 'string' &&
    typeof tokens?.accessToken === 'string' &&
    !!tokens.accessToken &&
    typeof tokens.refreshToken === 'string' &&
    !!tokens.refreshToken &&
    (tokens.expiresIn === undefined ||
      typeof tokens.expiresIn === 'number' ||
      typeof tokens.expiresIn === 'string') &&
    (expiresAt === undefined || Number.isFinite(expiresAt))
  );
}

async function getIndex(): Promise<SessionIndex | null> {
  const raw = await SecureStore.getItemAsync(sessionKey);
  if (!raw) return null;

  try {
    const index: Partial<SessionIndex> | null = JSON.parse(raw);
    if (
      typeof index?.id === 'string' &&
      /^[a-f0-9-]{36}$/i.test(index.id) &&
      typeof index.count === 'number' &&
      Number.isInteger(index.count) &&
      index.count > 0 &&
      index.count <= maxChunks
    ) {
      return { id: index.id, count: index.count };
    }
  } catch {
    // A malformed index cannot be used to address SecureStore keys.
  }
  return null;
}

function keys({ id, count }: SessionIndex) {
  return Array.from(
    { length: count },
    (_, index) => `${sessionKey}.${id}.${index}`
  );
}

async function deleteChunks(index: SessionIndex) {
  await Promise.all(keys(index).map((key) => SecureStore.deleteItemAsync(key)));
}

export async function saveSession(session: Session) {
  const previous = await getIndex();
  // Keep individual values below the SecureStore size limit, including on iOS.
  const chunks =
    encodeURIComponent(JSON.stringify(session)).match(/.{1,480}/g) ?? [];
  if (chunks.length > maxChunks)
    throw new Error('La sesión excede el tamaño permitido.');

  const next = { id: randomUUID(), count: chunks.length };
  try {
    for (const [index, key] of keys(next).entries()) {
      await SecureStore.setItemAsync(key, chunks[index]);
    }
    await SecureStore.setItemAsync(sessionKey, JSON.stringify(next));
  } catch (error) {
    await deleteChunks(next).catch(() => undefined);
    throw error;
  }
  if (previous) await deleteChunks(previous).catch(() => undefined);
}

export async function readSession(): Promise<Session | null> {
  const index = await getIndex();
  if (!index) return null;

  const chunks = await Promise.all(
    keys(index).map((key) => SecureStore.getItemAsync(key))
  );
  if (chunks.some((chunk) => chunk === null)) return null;
  try {
    const stored: unknown = JSON.parse(decodeURIComponent(chunks.join('')));
    return isSession(stored) ? stored : null;
  } catch {
    return null;
  }
}

export async function clearSession() {
  const index = await getIndex();
  if (index) await deleteChunks(index);
  await SecureStore.deleteItemAsync(sessionKey);
}

export async function getOrCreateDeviceId(): Promise<string> {
  const existing = await SecureStore.getItemAsync(deviceIdKey);
  if (existing && existing.trim()) return existing;
  const generated = randomUUID();
  await SecureStore.setItemAsync(deviceIdKey, generated);
  return generated;
}

export async function savePushRegistration(record: PushRegistration) {
  await SecureStore.setItemAsync(pushRegistrationKey, JSON.stringify(record));
}

export async function readPushRegistration(): Promise<PushRegistration | null> {
  const raw = await SecureStore.getItemAsync(pushRegistrationKey);
  if (!raw) return null;
  try {
    const parsed: Partial<PushRegistration> | null = JSON.parse(raw);
    if (
      typeof parsed?.userId === 'string' &&
      typeof parsed.pushToken === 'string' &&
      typeof parsed.platform === 'string' &&
      typeof parsed.deviceId === 'string' &&
      typeof parsed.updatedAt === 'string'
    ) {
      return parsed as PushRegistration;
    }
  } catch {
    // Ignore malformed push registration cache
  }
  return null;
}

export async function clearPushRegistration() {
  await SecureStore.deleteItemAsync(pushRegistrationKey);
}
