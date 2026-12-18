import React from 'react';
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';
import { IncidentLocationMap } from '../components/IncidentLocationMap';
import { ReportLocationMap } from '../components/ReportLocationMap';
import HaloMap from '../components/maps/HaloMap';

jest.mock('../components/maps/HaloMap', () => ({
  __esModule: true,
  default: 'HaloMap',
}));

test('GPS centers the map without marking the incident until explicitly chosen', async () => {
  const gps = { latitude: -16.497, longitude: -68.136 };
  const confirm = jest.fn();
  const locate = async () => gps;
  const view = render(
    <IncidentLocationMap
      locate={locate}
      onConfirm={confirm}
      onClose={jest.fn()}
    />
  );
  await waitFor(() =>
    expect(
      screen.getByRole('button', { name: 'Poner pin en mi GPS' })
    ).toBeTruthy()
  );
  expect(view.UNSAFE_getByType(HaloMap).props.center).toEqual(gps);
  expect(view.UNSAFE_getByType(HaloMap).props.pin).toBeUndefined();
  expect(
    screen.getByRole('button', { name: 'Confirmar punto' })
  ).toBeDisabled();
  fireEvent.press(screen.getByRole('button', { name: 'Poner pin en mi GPS' }));
  fireEvent.press(screen.getByRole('button', { name: 'Confirmar punto' }));
  expect(confirm).toHaveBeenCalledWith(gps);
});

test('report preview uses the shared map without editing the pin', () => {
  const view = render(
    <ReportLocationMap latitude={-16.5} longitude={-68.15} />
  );
  const map = view.UNSAFE_getByType(HaloMap);
  expect(map.props.mode).toBe('preview');
  expect(map.props.pin).toMatchObject({ latitude: -16.5, longitude: -68.15 });
  expect(screen.queryByRole('button', { name: 'Confirmar punto' })).toBeNull();
});

test('keeps the incident reference centered when GPS is available', async () => {
  const gps = { latitude: -16.497, longitude: -68.136 };
  const reference = { latitude: -16.495, longitude: -68.1365 };
  const locate = async () => gps;
  const view = render(
    <IncidentLocationMap locate={locate} reference={reference} />
  );
  await waitFor(() => {
    expect(
      screen.getByRole('button', { name: 'Poner pin en mi GPS' })
    ).toBeTruthy();
  });
  expect(view.UNSAFE_getByType(HaloMap).props.center).toEqual(reference);
  expect(view.UNSAFE_getByType(HaloMap).props.pin).toBeUndefined();
  fireEvent.press(screen.getByRole('button', { name: 'Ver mi ubicación' }));
  expect(view.UNSAFE_getByType(HaloMap).props.center).toEqual(gps);
});
