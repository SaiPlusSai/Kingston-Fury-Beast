import React from 'react';
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';
import { api } from '../api/client';
import { ProfileScreen } from '../screens/ProfileScreen';
import * as Location from 'expo-location';

jest.mock('expo-location', () => ({
  getForegroundPermissionsAsync: jest.fn(async () => ({
    status: 'undetermined',
  })),
  requestForegroundPermissionsAsync: jest.fn(async () => ({
    status: 'granted',
    granted: true,
  })),
}));

jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');
jest.mock('../api/client', () => ({
  api: { get: jest.fn(), put: jest.fn() },
  logout: jest.fn(),
}));
jest.mock('../store/useAuthStore', () => ({
  useAuthStore: (selector: (state: object) => unknown) =>
    selector({
      session: {
        user: {
          userId: 'u1',
          name: 'Ciudadana',
          email: 'test@example.invalid',
        },
      },
      updateUser: jest.fn(),
    }),
}));
jest.mock('../services/notificationService', () => ({
  registerPushTokenForCurrentUser: jest.fn(),
}));
jest.mock('../services/themePreference', () => ({
  saveThemePreference: jest.fn(async () => undefined),
}));

test('requests foreground location permission from the profile', async () => {
  (api.get as jest.Mock).mockResolvedValue({ data: { data: null } });
  render(<ProfileScreen />);
  fireEvent.press(screen.getByLabelText('Configurar ubicación'));
  await waitFor(() => {
    expect(Location.requestForegroundPermissionsAsync).toHaveBeenCalled();
    expect(screen.getByText('Permiso en primer plano: Permitido')).toBeTruthy();
  });
});

test('shows report counts and changes the password through the API', async () => {
  const get = api.get as jest.Mock;
  const put = api.put as jest.Mock;
  get.mockImplementation(
    (url: string, config?: { params?: { status?: string } }) =>
      Promise.resolve({
        data: {
          data:
            url === '/auth/me'
              ? null
              : { pagination: { total: config?.params?.status ? 2 : 5 } },
        },
      })
  );
  put.mockResolvedValue({ status: 200 });
  render(
    <ProfileScreen {...({} as React.ComponentProps<typeof ProfileScreen>)} />
  );
  await waitFor(() =>
    expect(screen.getByText('Reportes enviados: 5 · Resueltos: 2')).toBeTruthy()
  );
  fireEvent.changeText(
    screen.getByLabelText('Contraseña actual'),
    'Current123!'
  );
  fireEvent.changeText(screen.getByLabelText('Nueva contraseña'), 'New12345!');
  fireEvent.changeText(
    screen.getByLabelText('Confirmar contraseña'),
    'New12345!'
  );
  fireEvent.press(screen.getByLabelText('Actualizar contraseña'));
  await waitFor(() =>
    expect(screen.getByText('Contraseña actualizada.')).toBeTruthy()
  );
  expect(put).toHaveBeenCalledWith(
    '/auth/password',
    { currentPassword: 'Current123!', newPassword: 'New12345!' },
    expect.anything()
  );
});
