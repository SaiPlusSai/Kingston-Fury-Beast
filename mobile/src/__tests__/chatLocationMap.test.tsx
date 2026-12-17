import React from 'react';
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';
import { IncidentLocationMap } from '../components/IncidentLocationMap';
import { ReportLocationMap } from '../components/ReportLocationMap';
import MapView, { Marker } from 'react-native-maps';

jest.mock('react-native-maps', () => ({
  __esModule: true,
  default: 'MapView',
  Marker: 'Marker',
}));

test('GPS centers the map without marking the incident until explicitly chosen', async () => {
  const gps = { latitude: -16.497, longitude: -68.136 };
  const confirm = jest.fn();
  render(
    <IncidentLocationMap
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

test('report preview uses the shared light map without requesting GPS or editing the pin', () => {
  const view = render(
    <ReportLocationMap latitude={-16.5} longitude={-68.15} />
  );
  expect(view.UNSAFE_getByType(MapView).props.userInterfaceStyle).toBe('light');
  expect(view.UNSAFE_getByType(Marker).props.draggable).toBe(false);
  expect(screen.getByRole('button', { name: 'Acercar mapa' })).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Confirmar punto' })).toBeNull();
});
