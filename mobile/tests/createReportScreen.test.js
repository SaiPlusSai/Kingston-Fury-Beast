import React from 'react';
import { AppState } from 'react-native';
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';
import { CreateReportScreen } from '../src/screens/CreateReportScreen';
import { useNetworkStatus } from '../src/hooks/useNetworkStatus';
import { useUserLocation } from '../src/hooks/useUserLocation';
import { createOfflineSync } from '../src/services/offlineSyncService';
import { pickPhoto, removePhoto } from '../src/services/mediaService';

jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
jest.mock('../src/components/maps/HaloMap', () => 'HaloMap');
jest.mock('../src/api/client', () => ({ api: {} }));
jest.mock('../src/hooks/useNetworkStatus', () => ({
  useNetworkStatus: jest.fn(),
}));
jest.mock('../src/hooks/useUserLocation', () => ({
  useUserLocation: jest.fn(),
  DEFAULT_CITY_COORDINATES: { latitude: -16.5, longitude: -68.13 },
}));
jest.mock('../src/services/offlineSyncService', () => ({
  ...jest.requireActual('../src/services/offlineSyncService'),
  createOfflineSync: jest.fn(),
}));
jest.mock('../src/services/mediaService', () => ({
  PHOTO_LIMIT: 3,
  pickPhoto: jest.fn(),
  removePhoto: jest.fn(),
}));
jest.mock('../src/store/useAuthStore', () => {
  const state = { session: { user: { userId: 'QA-1' } }, epoch: 1 };
  return {
    useAuthStore: Object.assign((selector) => selector(state), {
      getState: () => state,
      subscribe: () => () => undefined,
    }),
  };
});

jest.setTimeout(15000);
const position = { latitude: -16.4955, longitude: -68.1336 };
const draft = {
  title: 'Bache en la avenida',
  description: 'Bache profundo junto al cruce peatonal.',
  category: 'infraestructura',
  ...position,
};

function fillReport() {
  fireEvent.changeText(screen.getByLabelText('Título'), draft.title);
  fireEvent.changeText(screen.getByLabelText('Descripción'), draft.description);
  fireEvent.press(screen.getByRole('button', { name: 'Elegir categoría' }));
  fireEvent.press(
    screen.getByRole('radio', { name: 'Infraestructura urbana' })
  );
}

beforeEach(() => {
  jest.resetAllMocks();
  jest.spyOn(AppState, 'addEventListener').mockReturnValue({ remove: jest.fn() });
  useUserLocation.mockReturnValue({
    locate: jest.fn().mockResolvedValue(position),
  });
});

test('sends a valid report with GPS and evidence through the queued workflow', async () => {
  useNetworkStatus.mockReturnValue(true);
  const evidence = {
    uri: 'file:///qa.jpg',
    fileName: 'qa.jpg',
    contentType: 'image/jpeg',
    size: 500,
  };
  pickPhoto.mockResolvedValue(evidence);
  const queue = jest.fn().mockResolvedValue('draft-1');
  const sync = jest.fn(async (_signal, progress, sent) => {
    progress({ progress: 1 });
    sent(1, 'INC-test');
    return 1;
  });
  createOfflineSync.mockReturnValue({
    queue,
    sync,
    count: jest.fn().mockResolvedValue(0),
  });
  render(<CreateReportScreen route={{ params: {} }} />);
  fireEvent.press(screen.getByText('Enviar reporte'));
  await screen.findByText('Escribe al menos 20 caracteres.');
  expect(queue).not.toHaveBeenCalled();
  fillReport();
  fireEvent.press(screen.getByText('Enviar reporte'));
  await screen.findByText(
    'Indica la ubicación del incidente mediante GPS o coordenadas válidas.'
  );
  fireEvent.press(screen.getByText('Usar mi ubicación'));
  fireEvent.press(screen.getByText('Introducir coordenadas manualmente'));
  await waitFor(() =>
    expect(screen.getByLabelText('Latitud')).toHaveProp(
      'value',
      String(position.latitude)
    )
  );
  fireEvent.press(screen.getByText('Tomar foto'));
  await screen.findByLabelText('Evidencia 1');
  fireEvent.press(screen.getByText('Enviar reporte'));
  await screen.findByText('Reporte enviado. ID: INC-test');
  expect(queue).toHaveBeenCalledWith(draft, [evidence]);
  expect(removePhoto).toHaveBeenCalledWith(evidence.uri);
});

test('saves the report offline and retries when connectivity returns', async () => {
  useNetworkStatus.mockReturnValue(false);
  const queue = jest.fn().mockResolvedValue('draft-1');
  const sync = jest.fn().mockResolvedValue(0);
  const count = jest.fn().mockResolvedValueOnce(0).mockResolvedValue(1);
  createOfflineSync.mockReturnValue({ queue, sync, count });
  const route = { params: { coordinates: position } };
  const view = render(<CreateReportScreen route={route} />);
  fillReport();
  fireEvent.press(screen.getByText('Guardar para enviar'));
  await screen.findByText(
    'Reporte guardado. Reintenta el envío cuando tengas conexión.'
  );
  expect(queue).toHaveBeenCalledWith(draft, []);
  expect(sync).not.toHaveBeenCalled();
  useNetworkStatus.mockReturnValue(true);
  view.rerender(<CreateReportScreen route={route} />);
  fireEvent.press(await screen.findByText('Reintentar envío'));
  await waitFor(() => expect(sync).toHaveBeenCalledTimes(1));
});
