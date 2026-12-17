import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { api } from '../api/client';
import { IncidentMapExplorer } from '../components/dashboard/IncidentMapExplorer';

jest.mock('../api/client', () => ({ api: { post: jest.fn() } }));
jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');
jest.mock('react-native-maps', () => ({
  __esModule: true,
  default: 'MapView',
  Marker: 'Marker',
}));
jest.mock('react-native-safe-area-context', () => ({ SafeAreaView: 'View' }));

const location = {
  state: 'denied' as const,
  center: { latitude: -16.5, longitude: -68.1 },
};
const report = {
  reportId: 'report',
  title: 'Semáforo',
  category: 'infraestructura',
  ...location.center,
  distanceKm: 1,
  createdAt: '2026-12-17T00:00:00Z',
};

test('explains why own reports cannot be voted on', () => {
  const view = render(
    <IncidentMapExplorer
      location={location}
      incidents={[{ ...report, voteState: 'own' }]}
      initialIds={['report']}
      onClose={jest.fn()}
      onRefresh={jest.fn()}
      onVote={jest.fn()}
    />
  );
  expect(
    view.getByText('Este reporte es tuyo. No puedes votarlo.')
  ).toBeTruthy();
  expect(view.queryByText('Sí, está ahí')).toBeNull();
});

test('sends a vote and updates the dashboard after confirmation', async () => {
  const onVote = jest.fn();
  const onRefresh = jest.fn();
  const result = { status: 'pending', upvotes: ['voter'], downvotes: [] };
  jest.mocked(api.post).mockResolvedValue({ data: { data: result } } as never);
  const view = render(
    <IncidentMapExplorer
      location={location}
      incidents={[{ ...report, voteState: 'available' }]}
      initialIds={['report']}
      onClose={jest.fn()}
      onRefresh={onRefresh}
      onVote={onVote}
    />
  );
  fireEvent.press(view.getByText('Sí, está ahí'));
  await waitFor(() =>
    expect(onVote).toHaveBeenCalledWith('report', 'upvote', result)
  );
  expect(api.post).toHaveBeenCalledWith('/reports/report/vote', {
    voteType: 'upvote',
  });
  expect(onRefresh).toHaveBeenCalled();
});
