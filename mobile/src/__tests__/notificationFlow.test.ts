/// <reference types="jest" />
/// <reference types="node" />

import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';
import { isRunningInExpoGo } from 'expo';
import {
  AndroidImportance,
  addNotificationReceivedListener,
  addNotificationResponseReceivedListener,
  addPushTokenListener,
  getExpoPushTokenAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
  type NotificationPermissionsStatus,
} from 'expo-notifications';
import { Platform } from 'react-native';
import { api, isValidApiBaseUrl, logout } from '../api/client';
import * as authStorage from '../services/authStorage';
import {
  ANDROID_CHANNELS,
  attachNotificationListeners,
  detachNotificationListeners,
  getNotificationServiceDiagnostics,
  maskPushToken,
  registerPushTokenForCurrentUser,
  resetNotificationServiceForTests,
} from '../services/notificationService';
import { useAuthStore } from '../store/useAuthStore';
import { useNotificationStore } from '../store/useNotificationStore';

jest.mock('expo/virtual/env', () => ({
  env: { EXPO_PUBLIC_API_URL: 'https://example.invalid/api' },
}));

jest.mock('expo', () => ({
  ...jest.requireActual<typeof import('expo')>('expo'),
  isRunningInExpoGo: jest.fn(() => false),
}));

jest.mock('expo-crypto', () => ({
  randomUUID: jest.requireActual<typeof import('crypto')>('crypto').randomUUID,
}));

const mockSecureData = new Map<string, string>();
jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async (key: string) => mockSecureData.get(key) ?? null),
  setItemAsync: jest.fn(async (key: string, value: string) => {
    mockSecureData.set(key, value);
  }),
  deleteItemAsync: jest.fn(async (key: string) => {
    mockSecureData.delete(key);
  }),
}));

jest.mock('expo-device', () => ({
  isDevice: true,
}));

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: {
    expoConfig: {
      extra: {
        eas: {
          projectId: '11111111-1111-4111-8111-111111111111',
        },
      },
    },
  },
}));

jest.mock('expo-notifications', () => ({
  AndroidImportance: { DEFAULT: 5, HIGH: 6, MAX: 7 },
  AndroidNotificationVisibility: { PUBLIC: 1 },
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(async () => null),
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  getExpoPushTokenAsync: jest.fn(),
  addNotificationReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  addNotificationResponseReceivedListener: jest.fn(() => ({
    remove: jest.fn(),
  })),
  addPushTokenListener: jest.fn(() => ({ remove: jest.fn() })),
  getLastNotificationResponse: jest.fn(() => null),
  getLastNotificationResponseAsync: jest.fn(async () => null),
}));

const sessionA: authStorage.Session = {
  user: { userId: 'usr-1', name: 'Juan Pérez' },
  tokens: { accessToken: 'jwt-valid', refreshToken: 'refresh-valid' },
};

const sessionB: authStorage.Session = {
  user: { userId: 'usr-2', name: 'María Gómez' },
  tokens: { accessToken: 'jwt-user-2', refreshToken: 'refresh-user-2' },
};

let httpMock: MockAdapter;
let apiMock: MockAdapter;

beforeEach(async () => {
  mockSecureData.clear();
  jest.clearAllMocks();
  resetNotificationServiceForTests();
  useNotificationStore.getState().reset();
  await useAuthStore.getState().signIn(sessionA);
  httpMock = new MockAdapter(axios);
  apiMock = new MockAdapter(api);
});

afterEach(() => {
  httpMock.restore();
  apiMock.restore();
});

test('keeps local notification listeners active and skips remote push in Android Expo Go', async () => {
  const platform = jest.replaceProperty(Platform, 'OS', 'android');
  jest.mocked(isRunningInExpoGo).mockReturnValue(true);

  try {
    attachNotificationListeners();
    expect(addNotificationReceivedListener).toHaveBeenCalledTimes(1);
    expect(addNotificationResponseReceivedListener).toHaveBeenCalledTimes(1);
    expect(addPushTokenListener).not.toHaveBeenCalled();
    await expect(registerPushTokenForCurrentUser()).resolves.toMatchObject({
      status: 'unsupported',
    });
    expect(useNotificationStore.getState().pushStatus).toBe('unsupported');
    expect(getPermissionsAsync).not.toHaveBeenCalled();
    expect(getExpoPushTokenAsync).not.toHaveBeenCalled();
  } finally {
    detachNotificationListeners();
    jest.mocked(isRunningInExpoGo).mockReturnValue(false);
    platform.restore();
  }
});

test('enforces HTTPS and rejects localhost in production API configurations', () => {
  const globalWithDev = globalThis as { __DEV__?: boolean };
  const prevDev = globalWithDev.__DEV__;
  globalWithDev.__DEV__ = false;

  try {
    expect(isValidApiBaseUrl('http://api.example.invalid/api')).toBe(false);
    expect(isValidApiBaseUrl('https://localhost:3000/api')).toBe(false);
    expect(isValidApiBaseUrl('https://10.0.2.2:3000/api')).toBe(false);
    expect(
      isValidApiBaseUrl(
        'https://1xh998qzp6.execute-api.us-east-1.amazonaws.com/api'
      )
    ).toBe(true);
  } finally {
    globalWithDev.__DEV__ = prevDev;
  }
});

test('handles denied notification permissions after creating Android channels without nagging repeatedly', async () => {
  jest.mocked(getPermissionsAsync).mockResolvedValue({
    status: 'undetermined',
    canAskAgain: true,
    granted: false,
    expires: 'never',
  } as NotificationPermissionsStatus);
  jest.mocked(requestPermissionsAsync).mockResolvedValue({
    status: 'denied',
    canAskAgain: true,
    granted: false,
    expires: 'never',
  } as NotificationPermissionsStatus);

  const first = await registerPushTokenForCurrentUser();
  expect(first.status).toBe('denied');
  expect(useNotificationStore.getState().pushStatus).toBe('denied');
  expect(getExpoPushTokenAsync).not.toHaveBeenCalled();

  if (Platform.OS === 'android') {
    expect(setNotificationChannelAsync).toHaveBeenCalledWith(
      ANDROID_CHANNELS.REPORT_UPDATES,
      expect.objectContaining({
        importance: AndroidImportance.HIGH,
      })
    );
    expect(setNotificationChannelAsync).toHaveBeenCalledWith(
      ANDROID_CHANNELS.EMERGENCY_ALERTS,
      expect.objectContaining({
        importance: AndroidImportance.MAX,
      })
    );
  }

  // Subsequent passive call in the same session does not re-open OS dialog
  const second = await registerPushTokenForCurrentUser();
  expect(second.status).toBe('denied');
  expect(requestPermissionsAsync).toHaveBeenCalledTimes(1);
});

test('registers ExpoPushToken via authenticated POST /users/push-token, deduplicates, syncs on switch, and unlinks on logout', async () => {
  jest.mocked(getPermissionsAsync).mockResolvedValue({
    status: 'granted',
    canAskAgain: true,
    granted: true,
    expires: 'never',
  } as NotificationPermissionsStatus);
  jest.mocked(getExpoPushTokenAsync).mockResolvedValue({
    type: 'expo',
    data: 'ExponentPushToken[expo-device-abc]',
  });

  const posted: { url?: string; auth?: string; body?: unknown }[] = [];
  apiMock.onPost('/users/push-token').reply((config) => {
    posted.push({
      url: config.url,
      auth: config.headers?.Authorization as string | undefined,
      body:
        typeof config.data === 'string' ? JSON.parse(config.data) : config.data,
    });
    return [
      200,
      { success: true, message: 'Push token registrado exitosamente' },
    ];
  });

  const logoutPayloads: unknown[] = [];
  httpMock.onPost('/auth/logout').reply((config) => {
    logoutPayloads.push(
      typeof config.data === 'string' ? JSON.parse(config.data) : config.data
    );
    return [200, { success: true }];
  });

  const first = await registerPushTokenForCurrentUser();
  expect(first.status).toBe('registered');
  expect(posted).toHaveLength(1);
  expect(posted[0].auth).toBe('Bearer jwt-valid');
  expect(posted[0].body).toEqual(
    expect.objectContaining({
      pushToken: 'ExponentPushToken[expo-device-abc]',
      platform: Platform.OS === 'ios' ? 'ios' : 'android',
      deviceId: expect.any(String),
    })
  );

  // Redundant registration is skipped for same user/token/device
  const second = await registerPushTokenForCurrentUser();
  expect(second.status).toBe('skipped');
  expect(posted).toHaveLength(1);

  // Account switch forces sync under the new citizen credentials
  await useAuthStore.getState().signIn(sessionB);
  const switched = await registerPushTokenForCurrentUser();
  expect(switched.status).toBe('registered');
  expect(posted).toHaveLength(2);
  expect(posted[1].auth).toBe('Bearer jwt-user-2');
  expect((await authStorage.readPushRegistration())?.userId).toBe('usr-2');

  // Logout unlinks push token + revokes refresh token in backend and clears cache
  await logout();
  expect(useAuthStore.getState().session).toBeNull();
  expect(await authStorage.readPushRegistration()).toBeNull();
  expect(logoutPayloads).toHaveLength(1);
  expect(logoutPayloads[0]).toEqual(
    expect.objectContaining({
      refreshToken: 'refresh-user-2',
      pushToken: 'ExponentPushToken[expo-device-abc]',
      deviceId: expect.any(String),
    })
  );
});

test('prevents duplicate listeners, configures SDK 58 foreground banner, and avoids auto-navigation on receive', () => {
  const removeSpy = jest.fn();
  jest
    .mocked(addNotificationReceivedListener)
    .mockReturnValue({ remove: removeSpy });
  jest
    .mocked(addNotificationResponseReceivedListener)
    .mockReturnValue({ remove: removeSpy });
  jest.mocked(addPushTokenListener).mockReturnValue({ remove: removeSpy });

  expect(maskPushToken('ExponentPushToken[secret-123]')).toBe(
    'ExponentPushToken[***]'
  );

  attachNotificationListeners();
  attachNotificationListeners();

  expect(removeSpy).toHaveBeenCalledTimes(3);
  expect(getNotificationServiceDiagnostics().activeListenersCount).toBe(3);

  const handlerConfig = jest.mocked(setNotificationHandler).mock.calls[0]?.[0];
  expect(handlerConfig).toBeDefined();

  const receivedListener = jest.mocked(addNotificationReceivedListener).mock
    .calls[1][0];

  receivedListener({
    date: Date.now(),
    request: {
      identifier: 'notif-fg-1',
      content: {
        title: 'Actualización',
        body: 'Tu reporte cambió de estado',
        data: { event: 'REPORT_STATUS_UPDATED', reportId: 'INC-777' },
        subtitle: null,
        categoryIdentifier: null,
        threadIdentifier: null,
        badge: undefined,
        sound: null,
      },
      trigger: { type: 'push' },
    },
  });

  const banner = useNotificationStore.getState().banner;
  expect(banner?.title).toBe('Actualización');
  expect(banner?.target).toEqual({
    screen: 'ReportDetail',
    params: { reportId: 'INC-777', fromNotification: true },
  });
  expect(useNotificationStore.getState().pendingTarget).toBeNull();

  detachNotificationListeners();
  expect(getNotificationServiceDiagnostics().activeListenersCount).toBe(0);
  expect(api).toBeDefined();
});

test('retries boundedly on transient 5xx registration errors and aborts cleanly on logout', async () => {
  jest.mocked(getPermissionsAsync).mockResolvedValue({
    status: 'granted',
    canAskAgain: true,
    granted: true,
    expires: 'never',
  } as NotificationPermissionsStatus);
  jest.mocked(getExpoPushTokenAsync).mockResolvedValue({
    type: 'expo',
    data: 'ExponentPushToken[retry-token]',
  });

  let attempts = 0;
  apiMock.onPost('/users/push-token').reply(() => {
    attempts += 1;
    return attempts === 1 ? [503] : [200, { success: true }];
  });

  const recovered = await registerPushTokenForCurrentUser();
  expect(recovered.status).toBe('registered');
  expect(attempts).toBe(2);

  // Logout during retry aborts without saving registration
  await authStorage.clearPushRegistration();
  let blockedAttempts = 0;
  apiMock.reset();
  apiMock.onPost('/users/push-token').reply(async () => {
    blockedAttempts += 1;
    await useAuthStore.getState().signOut();
    return [503];
  });

  const aborted = await registerPushTokenForCurrentUser({ force: true });
  expect(aborted.status).toBe('error');
  expect(blockedAttempts).toBe(1);
  expect(await authStorage.readPushRegistration()).toBeNull();
});
