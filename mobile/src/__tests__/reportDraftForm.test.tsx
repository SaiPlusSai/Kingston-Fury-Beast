import React from 'react';
import { render, screen, waitFor } from '@testing-library/react-native';
import { CreateReportScreen } from '../screens/CreateReportScreen';
import { parseReportDraft } from '../chat/reportDraft';
import { resolveDraftLocation } from '../chat/resolveDraftLocation';
import { useReportSubmission } from '../hooks/useReportSubmission';
import { useUserLocation } from '../hooks/useUserLocation';

jest.mock('../chat/resolveDraftLocation', () => ({
  resolveDraftLocation: jest.fn(),
}));
jest.mock('../hooks/useReportSubmission', () => ({
  useReportSubmission: jest.fn(),
}));
jest.mock('../hooks/useUserLocation', () => ({
  useUserLocation: jest.fn(),
  DEFAULT_CITY_COORDINATES: { latitude: -16.5, longitude: -68.15 },
}));
jest.mock('../hooks/useNetworkStatus', () => ({
  useNetworkStatus: () => true,
}));
jest.mock('../store/useAuthStore', () => ({
  useAuthStore: (
    select: (state: { session: { user: { userId: string } } }) => unknown
  ) => select({ session: { user: { userId: 'test' } } }),
}));
jest.mock('react-native-maps', () => ({
  __esModule: true,
  default: 'MapView',
  Marker: 'Marker',
}));
jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');

test('prefills the review form and resolves the pin without submitting', async () => {
  const run = jest.fn();
  jest
    .mocked(useReportSubmission)
    .mockReturnValue({
      run,
      pending: 0,
      progress: null,
      feedback: '',
      reportId: undefined,
      sending: false,
    });
  jest
    .mocked(useUserLocation)
    .mockReturnValue({
      locate: jest.fn(),
      loading: false,
      error: '',
      location: {
        state: 'unavailable',
        center: { latitude: -16.5, longitude: -68.15 },
      },
      position: { latitude: -16.5, longitude: -68.15 },
      retryLocation: jest.fn(),
    });
  const point = { latitude: -16.49, longitude: -68.12 };
  jest.mocked(resolveDraftLocation).mockResolvedValue(point);
  const draft = parseReportDraft(
    'Hubo un accidente en la avenida Costanera',
    'test-draft'
  )!;
  const props = {
    route: { params: { draft } },
  } as unknown as React.ComponentProps<typeof CreateReportScreen>;
  render(<CreateReportScreen {...props} />);
  await waitFor(() =>
    expect(screen.getByDisplayValue(draft.title)).toBeTruthy()
  );
  await waitFor(() =>
    expect(screen.getByText(/Ubicación aproximada/)).toBeTruthy()
  );
  expect(screen.getByDisplayValue(draft.description)).toBeTruthy();
  expect(screen.getByDisplayValue(draft.location)).toBeTruthy();
  expect(screen.getByText('Confirmar y enviar')).toBeTruthy();
  expect(run).not.toHaveBeenCalled();
});
