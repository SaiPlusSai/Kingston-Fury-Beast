import React from 'react';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';
import { ChatReportReview } from '../components/ChatReportReview';
import HaloMap from '../components/maps/HaloMap';
import {
  matchesPlaceReference,
  searchDraftPlaces,
} from '../chat/resolveDraftLocation';
import { useReportSubmission } from '../hooks/useReportSubmission';
import { pickPhoto, removePhoto } from '../services/mediaService';

jest.mock('../chat/resolveDraftLocation', () => ({
  ...jest.requireActual<typeof import('../chat/resolveDraftLocation')>(
    '../chat/resolveDraftLocation'
  ),
  searchDraftPlaces: jest.fn(),
}));
jest.mock('../hooks/useReportSubmission', () => ({
  useReportSubmission: jest.fn(),
}));
jest.mock('../hooks/useNetworkStatus', () => ({
  useNetworkStatus: () => true,
}));
jest.mock('../hooks/useUserLocation', () => ({
  useUserLocation: () => ({ locate: jest.fn() }),
}));
jest.mock('../store/useAuthStore', () => ({
  useAuthStore: (
    select: (state: { session: { user: { userId: string } } }) => unknown
  ) => select({ session: { user: { userId: 'citizen' } } }),
}));
jest.mock('../components/maps/HaloMap', () => ({
  __esModule: true,
  default: 'HaloMap',
}));

async function selectMapPoint(latitude: number, longitude: number) {
  const map = screen.UNSAFE_getAllByType(HaloMap).find(
    (item) => item.props.mode === 'picker'
  );
  if (!map) throw new Error('No se encontró el selector del mapa');
  await act(async () => {
    await map.props.onSelect({ latitude, longitude });
  });
}
jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');
jest.mock('../services/mediaService', () => ({
  PHOTO_LIMIT: 3,
  pickPhoto: jest.fn(),
  removePhoto: jest.fn(async () => undefined),
}));

test('attaches optional evidence to the confirmed report', async () => {
  const photo = { uri: 'file:///evidence.jpg', size: 1234 };
  jest.mocked(pickPhoto).mockResolvedValue(photo);
  const run = jest.fn(async () => ({
    status: 'sent' as const,
    reportId: 'INC-2',
  }));
  jest.mocked(useReportSubmission).mockReturnValue({
    run,
    sending: false,
    pending: 0,
    progress: null,
    feedback: '',
    reportId: undefined,
  });
  jest.mocked(searchDraftPlaces).mockResolvedValue([]);
  const { unmount } = render(
    <ChatReportReview
      draft={{
        id: 'photo',
        title: 'Accidente vial',
        category: 'accidente',
        description: 'Dos automóviles chocaron en la avenida.',
        location: 'Plaza San Francisco',
        useCurrentLocation: false,
      }}
      onCancel={jest.fn()}
      onFinish={jest.fn()}
    />
  );
  expect(screen.getByText('¿Quieres adjuntar una foto?')).toBeTruthy();
  expect(
    screen.getByRole('button', { name: 'Confirmar y enviar' })
  ).toBeDisabled();
  fireEvent.press(screen.getByRole('button', { name: 'Sí, adjuntar foto' }));
  fireEvent.press(screen.getByRole('button', { name: 'Elegir de galería' }));
  await waitFor(() =>
    expect(screen.getByLabelText('Evidencia 1')).toBeTruthy()
  );
  expect(run).not.toHaveBeenCalled();
  fireEvent.press(
    screen.getByRole('button', { name: 'Colocar pin en minimapa' })
  );
  await selectMapPoint(-16.5, -68.15);
  fireEvent.press(screen.getByRole('button', { name: 'Confirmar punto' }));
  fireEvent.press(screen.getByRole('button', { name: 'Confirmar y enviar' }));
  await waitFor(() =>
    expect(run).toHaveBeenCalledWith(
      expect.objectContaining({
        latitude: -16.5,
        longitude: -68.15,
      }),
      [photo],
      true
    )
  );
  unmount();
  expect(removePhoto).toHaveBeenCalledWith(photo.uri);
});

test('uses the reference for orientation and sends only a manually confirmed pin', async () => {
  const run = jest.fn(async () => ({
    status: 'sent' as const,
    reportId: 'INC-1',
  }));
  jest.mocked(useReportSubmission).mockReturnValue({
    run,
    sending: false,
    pending: 0,
    progress: null,
    feedback: '',
    reportId: undefined,
  });
  jest.mocked(searchDraftPlaces).mockResolvedValue([
    {
      label: 'Av. del Poeta cerca del teleférico celeste',
      latitude: -16.51,
      longitude: -68.12,
    },
  ]);
  const onFinish = jest.fn();
  render(
    <ChatReportReview
      draft={{
        id: 'draft',
        title: 'Accidente en Av. del Poeta',
        category: 'accidente',
        description: 'Accidente entre dos automóviles en Av. del Poeta.',
        location: 'Av. del Poeta cerca del teleférico celeste',
        useCurrentLocation: false,
      }}
      onCancel={jest.fn()}
      onFinish={onFinish}
    />
  );
  await waitFor(() =>
    expect(screen.getByText(/Referencia encontrada/)).toBeTruthy()
  );
  expect(run).not.toHaveBeenCalled();
  fireEvent.press(
    screen.getByRole('button', { name: 'Colocar pin en minimapa' })
  );
  expect(
    screen.getByRole('button', { name: 'Confirmar punto' })
  ).toBeDisabled();
  await selectMapPoint(-16.5102, -68.1203);
  fireEvent.press(screen.getByRole('button', { name: 'Confirmar punto' }));
  fireEvent.press(
    screen.getByRole('button', { name: 'No, continuar sin foto' })
  );
  fireEvent.press(screen.getByRole('button', { name: 'Confirmar y enviar' }));
  await waitFor(() =>
    expect(onFinish).toHaveBeenCalledWith('Reporte enviado. Código: INC-1')
  );
  expect(run).toHaveBeenCalledWith(
    {
      title: 'Accidente en Av. del Poeta',
      description: 'Accidente entre dos automóviles en Av. del Poeta.',
      category: 'accidente',
      latitude: -16.5102,
      longitude: -68.1203,
      location: 'Av. del Poeta cerca del teleférico celeste',
    },
    [],
    true
  );
});

test('does not send or select an unrelated location', async () => {
  const run = jest.fn();
  jest.mocked(useReportSubmission).mockReturnValue({
    run,
    sending: false,
    pending: 0,
    progress: null,
    feedback: '',
    reportId: undefined,
  });
  jest
    .mocked(searchDraftPlaces)
    .mockResolvedValue([
      { label: 'Av. del Poeta', latitude: -16.51, longitude: -68.12 },
    ]);
  render(
    <ChatReportReview
      draft={{
        id: 'light',
        title: 'Semáforo sin funcionamiento en la plaza San Francisco',
        category: 'infraestructura',
        description: 'Semáforo sin funcionamiento en la plaza San Francisco',
        location: 'la plaza San Francisco',
        useCurrentLocation: false,
      }}
      onCancel={jest.fn()}
      onFinish={jest.fn()}
    />
  );
  await waitFor(() =>
    expect(screen.getByText(/La coincidencia es aproximada/)).toBeTruthy()
  );
  fireEvent.press(
    screen.getByRole('button', { name: 'No, continuar sin foto' })
  );
  fireEvent.press(screen.getByRole('button', { name: 'Confirmar y enviar' }));
  expect(screen.getByText('Ubicar el incidente')).toBeTruthy();
  expect(run).not.toHaveBeenCalled();
});

test('requires the place name and type to match the reference', () => {
  expect(
    matchesPlaceReference(
      'la plaza San Francisco',
      'Plaza San Francisco, La Paz'
    )
  ).toBe(true);
  expect(
    matchesPlaceReference(
      'la plaza San Francisco',
      'Calle San Francisco, La Paz'
    )
  ).toBe(false);
  expect(
    matchesPlaceReference('la plaza San Francisco', 'Avenida del Poeta, La Paz')
  ).toBe(false);
  expect(
    matchesPlaceReference('Av. del Poeta', 'Avenida del Poeta, La Paz')
  ).toBe(true);
});
