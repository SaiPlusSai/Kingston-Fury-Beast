import React from 'react';
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';
import { ChatReportReview } from '../components/ChatReportReview';
import { searchDraftPlaces } from '../chat/resolveDraftLocation';
import { useReportSubmission } from '../hooks/useReportSubmission';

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
jest.mock('react-native-maps', () => ({
  __esModule: true,
  default: 'MapView',
  Marker: 'Marker',
}));
jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');

test('reviews a suggested place and sends only after confirmation', async () => {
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
  jest
    .mocked(searchDraftPlaces)
    .mockResolvedValue([
      { label: 'Av. del Poeta', latitude: -16.51, longitude: -68.12 },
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
  await waitFor(() => expect(screen.getByText('✓ Av. del Poeta')).toBeTruthy());
  expect(run).not.toHaveBeenCalled();
  fireEvent.press(screen.getByRole('button', { name: 'Confirmar y enviar' }));
  await waitFor(() =>
    expect(onFinish).toHaveBeenCalledWith('Reporte enviado. Código: INC-1')
  );
  expect(run).toHaveBeenCalledWith(
    {
      title: 'Accidente en Av. del Poeta',
      description: 'Accidente entre dos automóviles en Av. del Poeta.',
      category: 'accidente',
      latitude: -16.51,
      longitude: -68.12,
      location: 'Av. del Poeta cerca del teleférico celeste',
    },
    [],
    true
  );
});
