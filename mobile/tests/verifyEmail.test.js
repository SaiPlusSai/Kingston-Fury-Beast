import React from 'react';
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';
import { VerifyEmailScreen } from '../src/screens/VerifyEmailScreen';
import { confirmEmail, resendEmailCode } from '../src/api/client';

jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');
jest.mock('../src/api/client', () => ({
  confirmEmail: jest.fn(),
  resendEmailCode: jest.fn(),
}));

test('confirms a six-digit code and returns to login', async () => {
  const reset = jest.fn();
  confirmEmail.mockResolvedValue(undefined);
  render(
    <VerifyEmailScreen
      route={{ params: { email: 'test@example.invalid' } }}
      navigation={{ reset }}
    />
  );
  fireEvent.changeText(
    screen.getByLabelText('Código de verificación'),
    '12a3456'
  );
  fireEvent.press(screen.getByText('Confirmar correo'));
  await waitFor(() => expect(reset).toHaveBeenCalled());
  expect(confirmEmail).toHaveBeenCalledWith('test@example.invalid', '123456');
});

test('requests another code', async () => {
  resendEmailCode.mockResolvedValue(undefined);
  render(
    <VerifyEmailScreen
      route={{ params: { email: 'test@example.invalid' } }}
      navigation={{ reset: jest.fn() }}
    />
  );
  fireEvent.press(screen.getByText('Reenviar código'));
  await waitFor(() =>
    expect(resendEmailCode).toHaveBeenCalledWith('test@example.invalid')
  );
});
