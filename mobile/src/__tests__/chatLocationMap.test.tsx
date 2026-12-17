import React from 'react';
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';
import { ChatLocationMap } from '../components/ChatLocationMap';

jest.mock('react-native-maps', () => ({
  __esModule: true,
  default: 'MapView',
  Marker: 'Marker',
}));

test('GPS centers the map without marking the incident until explicitly chosen', async () => {
  const gps = { latitude: -16.497, longitude: -68.136 };
  const confirm = jest.fn();
  render(
    <ChatLocationMap
      locate={async () => gps}
      onConfirm={confirm}
      onClose={jest.fn()}
    />
  );
  await waitFor(() =>
    expect(
      screen.getByRole('button', { name: 'Poner pin en mi GPS' })
    ).toBeTruthy()
  );
  expect(
    screen.getByRole('button', { name: 'Confirmar punto' })
  ).toBeDisabled();
  fireEvent.press(screen.getByRole('button', { name: 'Poner pin en mi GPS' }));
  fireEvent.press(screen.getByRole('button', { name: 'Confirmar punto' }));
  expect(confirm).toHaveBeenCalledWith(gps);
});
