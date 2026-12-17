import React from 'react';
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';
import { api } from '../api/client';
import { ProfileScreen } from '../screens/ProfileScreen';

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
