import { create } from 'zustand';
import { toByteArray } from 'base64-js';
import {
  clearSession,
  isSession,
  readSession,
  saveSession,
  type Session,
} from '../services/authStorage';

type AuthState = {
  session: Session | null;
  loading: boolean;
  epoch: number;
  revision: number;
  message: string | null;
  restore: () => Promise<void>;
  signIn: (session: Session) => Promise<void>;
  signOut: () => Promise<void>;
  updateUser: (user: Session['user']) => Promise<void>;
  replaceTokens: (epoch: number, session: Session) => Promise<boolean>;
  expire: (epoch: number) => Promise<void>;
};

let pending = Promise.resolve();
function serialize<T>(operation: () => Promise<T>): Promise<T> {
  const result = pending.then(operation);
  pending = result.then(
    () => undefined,
    () => undefined
  );
  return result;
}

function receivedSession(session: Session): Session {
  if (!isSession(session))
    throw new Error('La API devolvió una sesión inválida.');
  const { accessToken, expiresIn } = session.tokens;
  let expiresAt = session.expiresAt;
  try {
    const payload = accessToken.split('.')[1];
    const padded = payload.padEnd(Math.ceil(payload.length / 4) * 4, '=');
    const { exp } = JSON.parse(String.fromCharCode(...toByteArray(padded)));
    if (typeof exp === 'number' && Number.isFinite(exp)) expiresAt = exp * 1000;
  } catch {
    // Opaque tokens can still use the numeric lifetime supplied by Cognito.
  }
  return {
    ...session,
    expiresAt:
      expiresAt ??
      (typeof expiresIn === 'number' && Number.isFinite(expiresIn)
        ? Date.now() + expiresIn * 1000
        : undefined),
  };
}

export const useAuthStore = create<AuthState>((set, get) => ({
  session: null,
  loading: true,
  epoch: 0,
  revision: 0,
  message: null,
  restore: () =>
    serialize(async () => {
      if (!get().loading) return;
      try {
        const session = await readSession();
        set({ session, loading: false });
      } catch {
        set({
          session: null,
          loading: false,
          message: 'No se pudo recuperar la sesión.',
        });
      }
    }),
  signIn: (data) =>
    serialize(async () => {
      const session = receivedSession(data);
      await saveSession(session);
      set({ session, loading: false, epoch: get().epoch + 1, message: null });
    }),
  signOut: () =>
    serialize(async () => {
      set({
        session: null,
        loading: false,
        epoch: get().epoch + 1,
        message: null,
      });
      await clearSession();
    }),
  updateUser: (user) =>
    serialize(async () => {
      const current = get();
      if (!current.session || current.session.user.userId !== user.userId) {
        return;
      }
      const next: Session = { ...current.session, user };
      await saveSession(next);
      set({ session: next });
    }),
  replaceTokens: (epoch, data) =>
    serialize(async () => {
      const current = get();
      if (current.epoch !== epoch || !current.session) return false;
      if (current.session.user.userId !== data.user.userId) {
        throw new Error('La renovación devolvió otro usuario.');
      }
      const session = receivedSession(data);
      await saveSession(session);
      set({ session, revision: current.revision + 1 });
      return true;
    }),
  expire: (epoch) =>
    serialize(async () => {
      if (get().epoch !== epoch) return;
      set({
        session: null,
        loading: false,
        epoch: epoch + 1,
        message: 'Tu sesión ha expirado',
      });
      await clearSession();
    }),
}));
