/// <reference types="jest" />
/// <reference types="node" />

import { createElement } from 'react';
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
} from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo, {
  type NetInfoState,
  NetInfoStateType,
} from '@react-native-community/netinfo';
import type { AxiosInstance } from 'axios';
import * as FileSystem from 'expo-file-system/legacy';
import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import HaloMap from '../components/maps/HaloMap';
import { groupIncidents } from '../components/maps/mapPresentation';
import { categoryFor } from '../components/dashboard/incidentPresentation';
import { EvidenceAttachments } from '../components/EvidenceAttachments';
import { CategorySelector } from '../components/CategorySelector';
import { LocationPicker } from '../components/LocationPicker';
import { InteractiveMap } from '../components/dashboard/InteractiveMap';
import type { NearbyIncident } from '../api/dashboard';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import {
  DEFAULT_CITY_COORDINATES,
  useUserLocation,
} from '../hooks/useUserLocation';
import { pickPhoto } from '../services/mediaService';
import {
  createOfflineSync,
  createSyncScheduler,
} from '../services/offlineSyncService';

jest.mock('../components/maps/HaloMap', () => ({
  __esModule: true,
  default: 'HaloMap',
}));

test('offers all official categories and exposes the selected radio state', () => {
  const onChange = jest.fn();
  const props = { disabled: false, onChange };
  const view = render(createElement(CategorySelector, props));
  fireEvent.press(view.getByLabelText('Elegir categoría'));
  expect(view.getAllByRole('radio')).toHaveLength(7);
  fireEvent.press(view.getByRole('radio', { name: 'Incendio' }));
  expect(onChange).toHaveBeenCalledWith('incendio');
  view.rerender(
    createElement(CategorySelector, { ...props, value: 'incendio' })
  );
  fireEvent.press(view.getByLabelText('Elegir categoría'));
  expect(
    view.getByRole('radio', { name: 'Incendio', checked: true })
  ).toBeTruthy();
});

test('confirms the coordinates selected on the location map', async () => {
  const onChange = jest.fn();
  const value = { latitude: -16.5, longitude: -68.15 };
  const next = { latitude: -16.51, longitude: -68.16 };
  const view = render(
    createElement(LocationPicker, { disabled: false, onChange, value })
  );
  fireEvent.press(
    view.getByRole('button', { name: 'Ajustar ubicación en el mapa' })
  );
  const maps = view.UNSAFE_getAllByType(HaloMap);
  const map = maps[maps.length - 1];
  expect(map.props.pin.color).toMatch(/^#[0-9a-f]{6}$/i);
  expect(map.props.editable).toBe(true);
  await act(async () => {
    await map.props.onSelect(next);
  });
  expect(onChange).not.toHaveBeenCalled();
  fireEvent.press(view.getByRole('button', { name: 'Confirmar punto' }));
  expect(onChange).toHaveBeenCalledWith(next);
  view.rerender(
    createElement(LocationPicker, { disabled: true, onChange, value })
  );
  expect(
    view.getByRole('button', { name: 'Ajustar ubicación en el mapa' })
  ).toBeDisabled();
  expect(onChange).toHaveBeenCalledTimes(1);
});

test('opens individual and grouped reports from the map', async () => {
  const location = {
    state: 'denied' as const,
    center: DEFAULT_CITY_COORDINATES,
  };
  const report: NearbyIncident = {
    ...location.center,
    reportId: 'one',
    title: 'Incidente',
    category: 'accidente',
    distanceKm: 0,
    createdAt: '2026-12-17T00:00:00Z',
  };
  const second = { ...report, reportId: 'two' };
  const onSelect = jest.fn();
  const onGroupSelect = jest.fn();
  const view = render(
    createElement(InteractiveMap, {
      location,
      incidents: [report, second],
      onSelect,
      onGroupSelect,
    })
  );
  const map = view.UNSAFE_getByType(HaloMap);
  await map.props.onIncidentPress(['one']);
  expect(onSelect).toHaveBeenCalledWith(report);
  await map.props.onIncidentPress(['one', 'two']);
  expect(onGroupSelect).toHaveBeenCalledWith([report, second]);
});

test('passes nearby reports to the map and groups them by zoom with valid pin colors', () => {
  const location = {
    state: 'denied' as const,
    center: DEFAULT_CITY_COORDINATES,
  };
  const report: NearbyIncident = {
    ...location.center,
    reportId: 'report-1',
    title: 'Reporte cercano',
    category: 'constructor',
    distanceKm: 0.1,
    createdAt: '2026-12-16T00:00:00Z',
  };
  const nextReport = { ...report, reportId: 'report-2' };
  const incidents = [report, nextReport];
  const view = render(createElement(InteractiveMap, { location, incidents }));
  expect(view.UNSAFE_getByType(HaloMap).props.incidents).toEqual(incidents);
  expect(groupIncidents(incidents, 0.11)).toEqual([incidents]);
  expect(groupIncidents(incidents, 0.004)).toEqual([[report], [nextReport]]);
  expect(categoryFor(report.category)).toEqual({
    label: 'Otros',
    color: '#475569',
  });
});

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual(
    '@react-native-async-storage/async-storage/jest/async-storage-mock'
  )
);
jest.mock('@react-native-community/netinfo', () => ({
  addEventListener: jest.fn(),
  NetInfoStateType: { wifi: 'wifi' },
}));
jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');
jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => undefined),
}));
jest.mock('expo-crypto', () => ({
  randomUUID: () =>
    jest
      .requireActual<typeof import('node:crypto')>('node:crypto')
      .randomUUID(),
  getRandomBytesAsync: async (size: number) =>
    new Uint8Array(
      jest
        .requireActual<typeof import('node:crypto')>('node:crypto')
        .randomBytes(size)
    ),
}));
jest.mock('expo-location', () => ({
  Accuracy: { High: 4 },
  requestForegroundPermissionsAsync: jest.fn(),
  hasServicesEnabledAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
}));
jest.mock('expo-image-picker', () => ({
  MediaTypeOptions: { Images: 'Images' },
  requestCameraPermissionsAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
}));
jest.mock('expo-image-manipulator', () => ({
  SaveFormat: { JPEG: 'jpeg' },
  manipulateAsync: jest.fn(),
}));
jest.mock('expo-file-system/legacy', () => {
  const files = new Map<string, string>();
  return {
    EncodingType: { Base64: 'base64' },
    FileSystemUploadType: { BINARY_CONTENT: 0 },
    documentDirectory: 'file:///documents/',
    cacheDirectory: 'file:///cache/',
    getInfoAsync: jest.fn(),
    makeDirectoryAsync: jest.fn(),
    readAsStringAsync: jest.fn(async (path: string) => files.get(path)),
    writeAsStringAsync: jest.fn(async (path: string, value: string) => {
      files.set(path, value);
    }),
    deleteAsync: jest.fn(async (path: string) => {
      for (const key of files.keys())
        if (key.startsWith(path)) files.delete(key);
    }),
    createUploadTask: jest.fn(),
  };
});

test('uses a safe GPS fallback on denial and applies a granted high-accuracy fix', async () => {
  jest
    .mocked(Location.requestForegroundPermissionsAsync)
    .mockResolvedValueOnce({ granted: false } as Location.PermissionResponse)
    .mockResolvedValueOnce({ granted: true } as Location.PermissionResponse);
  jest.mocked(Location.hasServicesEnabledAsync).mockResolvedValue(true);
  const coords = { latitude: -16.48, longitude: -68.15 };
  jest
    .mocked(Location.getCurrentPositionAsync)
    .mockResolvedValue({ coords } as Location.LocationObject);
  const { result } = renderHook(() => useUserLocation({ automatic: false }));
  await act(async () => {
    expect(await result.current.locate()).toBeNull();
  });
  expect(result.current.position).toEqual(DEFAULT_CITY_COORDINATES);
  expect(Location.getCurrentPositionAsync).not.toHaveBeenCalled();
  await act(async () => {
    expect(await result.current.locate()).toEqual(coords);
  });
  expect(Location.getCurrentPositionAsync).toHaveBeenCalledWith({
    accuracy: Location.Accuracy.High,
  });
});

test('detects loss and recovery of internet reachability', () => {
  const unsubscribe = jest.fn();
  jest.mocked(NetInfo.addEventListener).mockReturnValue(unsubscribe);
  const { result, unmount } = renderHook(useNetworkStatus);
  const listener = jest.mocked(NetInfo.addEventListener).mock.calls[0][0];
  const state = {
    type: NetInfoStateType.wifi,
    isConnected: true,
  } as NetInfoState;
  act(() => listener({ ...state, isInternetReachable: false } as NetInfoState));
  expect(result.current).toBe(false);
  act(() => listener({ ...state, isInternetReachable: true } as NetInfoState));
  expect(result.current).toBe(true);
  unmount();
  expect(unsubscribe).toHaveBeenCalledTimes(1);
});

test('reduces oversized photos while preserving the longest-edge limit', async () => {
  jest.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValue({
    canceled: false,
    assets: [{ uri: 'file:///camera.jpg', width: 3000, height: 4000 }],
  });
  jest
    .mocked(ImageManipulator.manipulateAsync)
    .mockResolvedValueOnce({
      uri: 'file:///large.jpg',
      width: 1440,
      height: 1920,
    })
    .mockResolvedValueOnce({
      uri: 'file:///small.jpg',
      width: 960,
      height: 1280,
    });
  jest
    .mocked(FileSystem.getInfoAsync)
    .mockResolvedValueOnce({
      exists: true,
      uri: 'file:///large.jpg',
      isDirectory: false,
      size: 1_200_000,
      modificationTime: 0,
    })
    .mockResolvedValueOnce({
      exists: true,
      uri: 'file:///small.jpg',
      isDirectory: false,
      size: 500_000,
      modificationTime: 0,
    });
  await expect(pickPhoto('library')).resolves.toEqual({
    uri: 'file:///small.jpg',
    size: 500_000,
  });
  expect(ImageManipulator.manipulateAsync).toHaveBeenNthCalledWith(
    1,
    'file:///camera.jpg',
    [{ resize: { height: 1920 } }],
    expect.objectContaining({ compress: 0.7 })
  );
  expect(FileSystem.deleteAsync).toHaveBeenCalledWith('file:///large.jpg', {
    idempotent: true,
  });
});

test('disables uploads at three attachments and exposes removal and upload progress', () => {
  const photos = [1, 2, 3].map((number) => ({
    uri: 'file:///photo-' + number,
    size: 100,
  }));
  const onAttach = jest.fn();
  const onRemove = jest.fn();
  render(
    createElement(EvidenceAttachments, {
      photos,
      busy: false,
      progress: { photo: 1, total: 3, progress: 0.5 },
      onAttach,
      onRemove,
    })
  );
  fireEvent.press(screen.getByText('Tomar foto'));
  fireEvent.press(screen.getByText('Elegir de galería'));
  expect(onAttach).not.toHaveBeenCalled();
  fireEvent.press(screen.getByLabelText('Quitar evidencia 2'));
  expect(onRemove).toHaveBeenCalledWith(photos[1]);
  expect(screen.getByRole('progressbar').props.accessibilityValue.now).toBe(50);
});

test('increases retry delays, stops when aborted and starts immediately after reconnecting', async () => {
  jest.useFakeTimers();
  const connection = new AbortController();
  const sync = jest.fn(async () => false);
  try {
    createSyncScheduler(connection.signal, sync)();
    await jest.advanceTimersByTimeAsync(1000);
    expect(sync).toHaveBeenCalledTimes(2);
    await jest.advanceTimersByTimeAsync(1999);
    expect(sync).toHaveBeenCalledTimes(2);
    await jest.advanceTimersByTimeAsync(1);
    expect(sync).toHaveBeenCalledTimes(3);

    connection.abort();
    await jest.advanceTimersByTimeAsync(30_000);
    expect(sync).toHaveBeenCalledTimes(3);

    sync.mockResolvedValueOnce(true);
    createSyncScheduler(new AbortController().signal, sync)();
    await jest.advanceTimersByTimeAsync(30_000);
    expect(sync).toHaveBeenCalledTimes(4);
  } finally {
    jest.useRealTimers();
  }
});

test('secures a queued report and photo, then retries the same submission without reuploading', async () => {
  await AsyncStorage.clear();
  const evidence = { uri: 'file:///private.jpg', size: 7 };
  await FileSystem.writeAsStringAsync(evidence.uri, 'cHJpdmF0ZQ==');
  const upload = jest.fn(async () => ({ status: 200 }));
  jest.mocked(FileSystem.createUploadTask).mockReturnValue({
    uploadAsync: upload,
    cancelAsync: jest.fn(async () => undefined),
  } as unknown as FileSystem.UploadTask);
  const post = jest
    .fn()
    .mockResolvedValueOnce({
      data: {
        data: {
          uploadUrl: 'https://s3.example.com/evidence',
          key: 'reports/picture.jpg',
          publicUrl: 'https://s3.example.com/evidence',
        },
      },
    })
    .mockRejectedValueOnce(new Error('Conexión perdida'))
    .mockResolvedValueOnce({ data: { data: { reportId: 'INC-report' } } });
  const api = { post } as unknown as AxiosInstance;
  const queue = createOfflineSync('test-citizen', api);
  const report = {
    title: 'Reporte privado',
    description: 'Descripción privada del incidente.',
    category: 'otros' as const,
    latitude: -16.4,
    longitude: -68.1,
  };
  const id = await queue.queue(report, [evidence]);
  const keys = await AsyncStorage.getAllKeys();
  const ciphertext = await AsyncStorage.getItem(keys[0]);
  expect(ciphertext).not.toContain(report.description);
  const encryptedPhoto = jest
    .mocked(FileSystem.writeAsStringAsync)
    .mock.calls.find(([path]) => path.endsWith('.enc'));
  expect(encryptedPhoto?.[1]).not.toContain('cHJpdmF0ZQ==');
  expect(post).not.toHaveBeenCalled();
  expect(await createOfflineSync('other-citizen', api).count()).toBe(0);
  const onProgress = jest.fn();
  const onSent = jest.fn();
  const signal = new AbortController().signal;
  await expect(queue.sync(signal, onProgress, onSent)).rejects.toThrow(
    'Conexión perdida'
  );
  expect(await queue.count()).toBe(1);
  const resumed = createOfflineSync('test-citizen', api);
  const operation = resumed.sync(signal, onProgress, onSent);
  expect(resumed.sync(signal, onProgress, onSent)).toBe(operation);
  const later = resumed.sync(new AbortController().signal, onProgress, onSent);
  await expect(operation).resolves.toBe(1);
  await expect(later).resolves.toBe(0);
  expect(FileSystem.createUploadTask).toHaveBeenCalledWith(
    expect.stringMatching(/^https:/),
    expect.any(String),
    expect.objectContaining({
      httpMethod: 'PUT',
      headers: { 'Content-Type': 'image/jpeg' },
    }),
    expect.any(Function)
  );
  expect(upload).toHaveBeenCalledTimes(1);
  const submission = expect.objectContaining({
    ...report,
    clientRequestId: id,
    imageKeys: ['reports/picture.jpg'],
  });
  expect(post).toHaveBeenNthCalledWith(2, '/reports', submission, { signal });
  expect(post).toHaveBeenNthCalledWith(3, '/reports', submission, { signal });
  expect(await resumed.count()).toBe(0);
  expect(onSent).toHaveBeenCalledWith(1, 'INC-report');
});
