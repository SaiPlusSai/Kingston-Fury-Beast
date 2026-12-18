import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';
import * as SecureStore from 'expo-secure-store';
import {
  api as appApi,
  createApiClient,
  login,
  register,
} from '../src/api/client';
import {
  clearSession,
  readSession,
  saveSession,
} from '../src/services/authStorage';
import { useAuthStore } from '../src/store/useAuthStore';

jest.mock('expo-crypto', () => ({ randomUUID: require('crypto').randomUUID }));
jest.mock('expo/virtual/env', () => ({
  env: { EXPO_PUBLIC_API_URL: 'https://example.invalid/api' },
}));
jest.mock('expo-secure-store', () => {
  const values = new Map();
  return {
    getItemAsync: jest.fn(async (key) => values.get(key) ?? null),
    setItemAsync: jest.fn(async (key, value) => {
      values.set(key, value);
    }),
    deleteItemAsync: jest.fn(async (key) => {
      values.delete(key);
    }),
  };
});

const baseURL = 'https://example.invalid/api';
const initial = {
  user: { userId: 'citizen-1', name: 'Ciudadanía' },
  tokens: { accessToken: 'first', refreshToken: 'refresh-first' },
};
const renewed = {
  ...initial,
  tokens: { accessToken: 'second', refreshToken: 'refresh-next' },
};
let mock;
let api;
const auth = () => useAuthStore.getState();

beforeEach(async () => {
  await auth().signOut();
  mock = new MockAdapter(axios);
  api = createApiClient(baseURL);
});

afterEach(() => mock.restore());

test('registers a citizen and waits for email verification', async () => {
  const registration = new MockAdapter(appApi);
  try {
    const input = {
      name: 'Ciudadana',
      email: 'citizen@example.invalid',
      password: 'Test123!',
      residenceZone: 'Centro',
    };
    registration.onPost('/auth/register').reply(({ data }) => {
      expect(JSON.parse(data)).toEqual({
        ...input,
        requireEmailVerification: true,
      });
      return [
        201,
        { data: { verificationRequired: true, email: input.email } },
      ];
    });
    await register(input);
    expect(auth().session).toBeNull();
    expect(await readSession()).toBeNull();
  } finally {
    registration.restore();
  }
});

test('restores the login from main using the central client and secure session', async () => {
  const loginMock = new MockAdapter(appApi);
  try {
    loginMock.onPost('/auth/login').reply(({ data, headers }) => {
      expect(JSON.parse(data)).toEqual({
        email: 'citizen@example.invalid',
        password: 'test-password',
      });
      expect(headers.has('Authorization')).toBe(false);
      return [200, { data: initial }];
    });
    await login('citizen@example.invalid', 'test-password');
    expect(auth().session).toEqual(initial);
    expect(await readSession()).toEqual(initial);
  } finally {
    loginMock.restore();
  }
});

test('writes, restores and deletes a session with tokens larger than one native entry', async () => {
  const session = {
    ...initial,
    tokens: { ...initial.tokens, accessToken: 'x'.repeat(5000) },
  };
  await saveSession(session);
  expect(await readSession()).toEqual(session);
  expect(
    SecureStore.setItemAsync.mock.calls.every(
      ([, value]) => value.length <= 480
    )
  ).toBe(true);
  await clearSession();
  expect(await readSession()).toBeNull();
});

test('retains the prior session if replacement chunks fail before commit', async () => {
  await saveSession(initial);
  SecureStore.setItemAsync.mockRejectedValueOnce(new Error('storage failure'));
  await expect(saveSession(renewed)).rejects.toThrow('storage failure');
  expect(await readSession()).toEqual(initial);
});

test('restores, signs in and signs out through Zustand', async () => {
  useAuthStore.setState({ loading: true });
  await Promise.all([auth().restore(), auth().restore()]);
  expect(auth()).toMatchObject({ loading: false, session: null });
  await auth().signIn(initial);
  expect(auth().session.user).toEqual(initial.user);
  useAuthStore.setState({ session: null, loading: true });
  await auth().restore();
  expect(auth().session.tokens).toEqual(initial.tokens);
  await auth().signOut();
  expect(auth().session).toBeNull();
  expect(await readSession()).toBeNull();
});

test('shares one refresh across concurrent 401s and persists rotated tokens', async () => {
  await auth().signIn(initial);
  mock
    .onGet('/reports')
    .reply(({ headers }) =>
      headers.get('Authorization') === 'Bearer second' ? [200] : [401]
    );
  mock.onPost('/auth/refresh').reply(async ({ data, headers }) => {
    expect(headers.has('Authorization')).toBe(false);
    expect(JSON.parse(data)).toEqual({ refreshToken: 'refresh-first' });
    await new Promise((resolve) => setTimeout(resolve, 10));
    return [200, { data: renewed }];
  });
  const responses = await Promise.all([
    api.get('/reports'),
    api.get('/reports'),
  ]);
  expect(responses.map(({ status }) => status)).toEqual([200, 200]);
  expect(mock.history.post).toHaveLength(1);
  expect(mock.history.get).toHaveLength(4);
  expect((await readSession()).tokens).toEqual(renewed.tokens);
});

test('refreshes before dispatch when the backend JWT has less than five minutes left', async () => {
  const payload = Buffer.from(
    JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 60 })
  ).toString('base64url');
  await auth().signIn({
    ...initial,
    tokens: {
      ...initial.tokens,
      accessToken: `header.${payload}.sig`,
      expiresIn: '15m',
    },
  });
  mock.onPost('/auth/refresh').reply(200, { data: renewed });
  mock.onGet('/reports').reply(({ headers }) => {
    expect(headers.get('Authorization')).toBe('Bearer second');
    return [200];
  });
  await api.get('/reports');
  expect(mock.history.get).toHaveLength(1);
  expect(mock.history.post).toHaveLength(1);
});

test('a definitively rejected refresh clears storage and exposes the expiration message', async () => {
  await auth().signIn(initial);
  mock.onGet('/reports').reply(401);
  mock.onPost('/auth/refresh').reply(401);
  await expect(api.get('/reports')).rejects.toMatchObject({
    response: { status: 401 },
  });
  expect(auth()).toMatchObject({
    session: null,
    message: 'Tu sesión ha expirado',
  });
  expect(await readSession()).toBeNull();
  expect(mock.history.get).toHaveLength(1);
});

test('a transient refresh failure preserves the existing session', async () => {
  await auth().signIn(initial);
  mock.onGet('/reports').reply(401);
  mock.onPost('/auth/refresh').networkError();
  await expect(api.get('/reports')).rejects.toThrow('Network Error');
  expect((await readSession()).tokens).toEqual(initial.tokens);
});

test('a second 401 on replay stops after one refresh', async () => {
  await auth().signIn(initial);
  mock.onGet('/reports').reply(401);
  mock.onPost('/auth/refresh').reply(200, { data: renewed });
  await expect(api.get('/reports')).rejects.toMatchObject({
    response: { status: 401 },
  });
  expect(mock.history.get).toHaveLength(2);
  expect(mock.history.post).toHaveLength(1);
});

test('a late 401 reuses the completed refresh even when the access token is identical', async () => {
  await auth().signIn(initial);
  let releaseLate;
  const late = new Promise((resolve) => {
    releaseLate = resolve;
  });
  let isReplay = false;
  mock.onGet('/late').reply(() => {
    if (isReplay) return [200];
    isReplay = true;
    return late;
  });
  mock.onGet('/first').replyOnce(401);
  mock.onGet('/first').reply(200);
  mock.onPost('/auth/refresh').reply(200, {
    data: {
      ...initial,
      tokens: { ...initial.tokens, refreshToken: 'rotated' },
    },
  });
  const delayedRequest = api.get('/late');
  await api.get('/first');
  releaseLate([401]);
  await expect(delayedRequest).resolves.toMatchObject({ status: 200 });
  expect(mock.history.post).toHaveLength(1);
});

test('logout during refresh cancels replay and does not recreate the session', async () => {
  await auth().signIn(initial);
  mock.onGet('/reports').reply(401);
  mock.onPost('/auth/refresh').reply(async () => {
    await auth().signOut();
    return [200, { data: renewed }];
  });
  await expect(api.get('/reports')).rejects.toMatchObject({
    code: 'ERR_CANCELED',
  });
  expect(auth().session).toBeNull();
  expect(await readSession()).toBeNull();
  expect(mock.history.get).toHaveLength(1);
});

test('rejects unconfigured and external destinations before dispatch', async () => {
  await expect(createApiClient().get('/reports')).rejects.toThrow(
    'EXPO_PUBLIC_API_URL'
  );
  await auth().signIn(initial);
  await expect(api.get('https://elsewhere.invalid/reports')).rejects.toThrow(
    'solo admite'
  );
  expect(mock.history.get).toHaveLength(0);
});

test('restores secure data once and reports a storage failure without opening a session', async () => {
  await saveSession(initial);
  useAuthStore.setState({ loading: true });
  await auth().restore();
  await auth().restore();
  expect(auth()).toMatchObject({ session: initial, loading: false });
  SecureStore.getItemAsync.mockRejectedValueOnce(
    new Error('storage unavailable')
  );
  useAuthStore.setState({ loading: true });
  await auth().restore();
  expect(auth()).toMatchObject({ session: null, loading: false });
});

test('persists same-user profile updates and rejects a cross-account token refresh', async () => {
  await auth().signIn(initial);
  const updated = { ...initial.user, name: 'Nombre actualizado' };
  await auth().updateUser(updated);
  await auth().updateUser({ ...updated, userId: 'other' });
  expect((await readSession()).user).toEqual(updated);
  await expect(
    auth().replaceTokens(auth().epoch, {
      ...renewed,
      user: { userId: 'other' },
    })
  ).rejects.toThrow('La renovación devolvió otro usuario.');
  expect((await readSession()).tokens).toEqual(initial.tokens);
});
