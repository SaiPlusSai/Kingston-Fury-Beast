/// <reference types="jest" />
/// <reference types="node" />

import { createElement } from 'react';
import { render, screen, waitFor } from '@testing-library/react-native';
import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';
import type { NotificationResponse } from 'expo-notifications';
import { api, logout } from '../api/client';
import * as navigationRefModule from '../navigation/navigationRef';
import { MainTabs } from '../navigation/MainTabs';
import { RootNavigator } from '../navigation/RootNavigator';
import { ReportDetailScreen } from '../screens/ReportDetailScreen';
import * as authStorage from '../services/authStorage';
import {
  flushPendingNotificationTarget,
  handleNotificationResponse,
  parseNotificationTarget,
  resetProcessedNotificationsForTests,
} from '../services/notificationRouter';
import { useAuthStore } from '../store/useAuthStore';
import { useNotificationStore } from '../store/useNotificationStore';

jest.mock('expo/virtual/env', () => ({
  env: { EXPO_PUBLIC_API_URL: 'https://example.invalid/api' },
}));

jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');
jest.mock('../components/ReportLocationMap', () => ({
  ReportLocationMap: () => null,
}));
jest.mock('react-native-maps', () => ({
  __esModule: true,
  default: 'MapView',
  Marker: 'Marker',
}));
jest.mock('../theme', () => {
  const actual = jest.requireActual<typeof import('../theme')>('../theme');
  return {
    ...actual,
    useHaloTheme: () => ({
      colors: actual.colors,
      ui: actual.ui,
      mode: 'light',
    }),
  };
});
jest.mock('../screens/HomeScreen', () => ({ HomeScreen: 'HomeScreen' }));
jest.mock('../screens/CreateReportScreen', () => ({
  CreateReportScreen: 'CreateReportScreen',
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

const sampleSession: authStorage.Session = {
  user: { userId: 'usr-1', name: 'Ana' },
  tokens: { accessToken: 'jwt', refreshToken: 'ref' },
};

function makeResponse(
  id: string,
  data: Record<string, unknown>,
  date = 1700000000000
): NotificationResponse {
  return {
    actionIdentifier: 'expo.modules.notifications.actions.DEFAULT',
    notification: {
      date,
      request: {
        identifier: id,
        content: {
          title: 'HALO',
          body: 'Actualización',
          data,
          subtitle: null,
          categoryIdentifier: null,
          threadIdentifier: null,
          badge: undefined,
          sound: null,
        },
        trigger: { type: 'push' },
      },
    },
  };
}

let httpMock: MockAdapter;
let apiMock: MockAdapter;

beforeEach(async () => {
  mockSecureData.clear();
  jest.clearAllMocks();
  resetProcessedNotificationsForTests();
  useNotificationStore.getState().reset();
  await useAuthStore.getState().signOut();
  httpMock = new MockAdapter(axios);
  apiMock = new MockAdapter(api);
});

afterEach(() => {
  httpMock.restore();
  apiMock.restore();
});

test('rejects invalid payloads, traversal attempts, and disallowed schemes', () => {
  expect(parseNotificationTarget(null)).toBeNull();
  expect(parseNotificationTarget({ reportId: '../secret' })).toBeNull();
  expect(parseNotificationTarget({ reportId: '' })).toBeNull();
  expect(
    parseNotificationTarget({ url: 'https://malicious.example.com/reports/1' })
  ).toBeNull();
  expect(parseNotificationTarget({ url: 'javascript:alert(1)' })).toBeNull();
  expect(
    parseNotificationTarget({
      event: 'UNKNOWN_DANGEROUS_ACTION',
      reportId: 'INC-1',
    })
  ).toBeNull();

  expect(
    parseNotificationTarget({
      event: 'REPORT_STATUS_UPDATED',
      metadata: { reportId: 'INC-123' },
    })
  ).toEqual({
    screen: 'ReportDetail',
    params: { reportId: 'INC-123', fromNotification: true },
  });

  expect(
    parseNotificationTarget({
      url: 'com.kingstonfurybeast.halo://reports/INC-456',
    })
  ).toEqual({
    screen: 'ReportDetail',
    params: { reportId: 'INC-456', fromNotification: true },
  });
});

test('deduplicates identical notification interaction so cold-start and listener navigate only once', async () => {
  const readySpy = jest
    .spyOn(navigationRefModule.navigationRef, 'isReady')
    .mockReturnValue(true);
  const navSpy = jest
    .spyOn(navigationRefModule, 'navigateToNotificationTarget')
    .mockReturnValue(true);

  await useAuthStore.getState().signIn(sampleSession);

  try {
    const response = makeResponse('notif-1', {
      event: 'REPORT_STATUS_UPDATED',
      reportId: 'INC-900',
    });

    expect(handleNotificationResponse(response)).toBe(true);
    expect(handleNotificationResponse(response)).toBe(false);
    expect(navSpy).toHaveBeenCalledTimes(1);
    expect(navSpy).toHaveBeenCalledWith({
      screen: 'ReportDetail',
      params: { reportId: 'INC-900', fromNotification: true },
    });
  } finally {
    readySpy.mockRestore();
    navSpy.mockRestore();
  }
});

test('defers navigation until login when unauthenticated, flushes after signIn, and clears pending target on logout', async () => {
  const readySpy = jest
    .spyOn(navigationRefModule.navigationRef, 'isReady')
    .mockReturnValue(true);
  const navSpy = jest
    .spyOn(navigationRefModule, 'navigateToNotificationTarget')
    .mockReturnValue(true);

  try {
    const response = makeResponse('notif-cold-1', {
      event: 'REPORT_STATUS_UPDATED',
      reportId: 'INC-321',
    });

    expect(handleNotificationResponse(response)).toBe(false);
    expect(navSpy).not.toHaveBeenCalled();
    expect(useNotificationStore.getState().pendingTarget).toEqual({
      screen: 'ReportDetail',
      params: { reportId: 'INC-321', fromNotification: true },
    });

    await useAuthStore.getState().signIn(sampleSession);
    expect(flushPendingNotificationTarget()).toBe(true);
    expect(navSpy).toHaveBeenCalledTimes(1);
    expect(useNotificationStore.getState().pendingTarget).toBeNull();

    const second = makeResponse('notif-cold-2', {
      event: 'REPORT_STATUS_UPDATED',
      reportId: 'INC-999',
    });
    readySpy.mockReturnValue(false);
    handleNotificationResponse(second);
    expect(useNotificationStore.getState().pendingTarget).not.toBeNull();

    httpMock.onPost('/auth/logout').reply(200, { success: true });
    await logout();
    expect(useNotificationStore.getState().pendingTarget).toBeNull();
  } finally {
    readySpy.mockRestore();
    navSpy.mockRestore();
  }
});

test('RootNavigator mounts signedIn tree and onReady flushes deferred notification only when signedIn', async () => {
  const readySpy = jest
    .spyOn(navigationRefModule.navigationRef, 'isReady')
    .mockReturnValue(true);
  const navSpy = jest
    .spyOn(navigationRefModule, 'navigateToNotificationTarget')
    .mockReturnValue(true);

  try {
    useNotificationStore.getState().setPendingTarget({
      screen: 'ReportDetail',
      params: { reportId: 'INC-555', fromNotification: true },
    });

    const signedOutTree = RootNavigator({ sessionStatus: 'signedOut' });
    signedOutTree.props.onReady?.();
    expect(navSpy).not.toHaveBeenCalled();

    await useAuthStore.getState().signIn(sampleSession);
    const signedInTree = RootNavigator({ sessionStatus: 'signedIn' });
    expect(signedInTree.props.children.type).toBe(MainTabs);
    signedInTree.props.onReady?.();
    expect(navSpy).toHaveBeenCalledWith({
      screen: 'ReportDetail',
      params: { reportId: 'INC-555', fromNotification: true },
    });
  } finally {
    readySpy.mockRestore();
    navSpy.mockRestore();
  }
});

test('ReportDetailScreen fetches authenticated API and rejects unauthorized, missing, or deleted reports', async () => {
  await useAuthStore.getState().signIn(sampleSession);

  apiMock.onGet('/reports/INC-888').reply(200, {
    data: {
      reportId: 'INC-888',
      userId: 'usr-1',
      title: 'Luminaria averiada en Sopocachi',
      category: 'infraestructura',
      description: 'Poste apagado frente al parque desde ayer.',
      latitude: -16.51234,
      longitude: -68.12345,
      status: 'in_progress',
      priority: 'high',
      createdAt: '2026-12-15T10:00:00.000Z',
    },
  });

  const navigationStub = { navigate: jest.fn() } as unknown as Parameters<
    typeof ReportDetailScreen
  >[0]['navigation'];

  render(
    createElement(ReportDetailScreen, {
      navigation: navigationStub,
      route: {
        key: 'ReportDetail-1',
        name: 'ReportDetail',
        params: { reportId: 'INC-888', fromNotification: true },
      },
    })
  );

  await waitFor(() => {
    expect(screen.getByText('Luminaria averiada en Sopocachi')).toBeTruthy();
  });
  expect(screen.getByText('En Progreso')).toBeTruthy();

  apiMock.onGet('/reports/INC-FORBIDDEN').reply(403, { message: 'Forbidden' });
  render(
    createElement(ReportDetailScreen, {
      navigation: navigationStub,
      route: {
        key: 'ReportDetail-2',
        name: 'ReportDetail',
        params: { reportId: 'INC-FORBIDDEN', fromNotification: true },
      },
    })
  );

  await waitFor(() => {
    expect(screen.getByText('Acceso denegado')).toBeTruthy();
  });

  apiMock.onGet('/reports/INC-DELETED').reply(200, {
    data: {
      reportId: 'INC-DELETED',
      userId: 'usr-1',
      title: 'Borrado',
      category: 'otro',
      description: 'Registro eliminado',
      latitude: -16.5,
      longitude: -68.15,
      status: 'deleted',
      priority: 'low',
      createdAt: '2026-12-15T10:00:00.000Z',
    },
  });
  render(
    createElement(ReportDetailScreen, {
      navigation: navigationStub,
      route: {
        key: 'ReportDetail-3',
        name: 'ReportDetail',
        params: { reportId: 'INC-DELETED', fromNotification: true },
      },
    })
  );

  await waitFor(() => {
    expect(screen.getByText('Reporte eliminado')).toBeTruthy();
  });

  apiMock.onGet('/reports/INC-404').reply(404, { message: 'Not found' });
  render(
    createElement(ReportDetailScreen, {
      navigation: navigationStub,
      route: {
        key: 'ReportDetail-4',
        name: 'ReportDetail',
        params: { reportId: 'INC-404', fromNotification: true },
      },
    })
  );

  await waitFor(() => {
    expect(screen.getByText('Reporte no encontrado')).toBeTruthy();
  });
});
