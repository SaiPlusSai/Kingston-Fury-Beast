import React from 'react';
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';
import { api, login, register } from '../src/api/client';
import { useMyReports } from '../src/hooks/useMyReports';
import { LoginScreen } from '../src/screens/LoginScreen';
import { RegisterScreen } from '../src/screens/RegisterScreen';
import { MyReportsScreen } from '../src/screens/MyReportsScreen';
import { ReportDetailScreen } from '../src/screens/ReportDetailScreen';

jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');
jest.mock('../src/api/client', () => ({
  api: { get: jest.fn(), post: jest.fn() },
  login: jest.fn(),
  register: jest.fn(),
}));
jest.mock('../src/store/useAuthStore', () => ({
  useAuthStore: (selector) => selector({}),
}));
jest.mock('../src/hooks/useMyReports', () => ({ useMyReports: jest.fn() }));
jest.mock('../src/components/ReportLocationMap', () => ({
  ReportLocationMap: () => null,
}));

const report = {
  reportId: 'INC-01',
  title: 'Bache en la avenida',
  description: 'Bache junto al cruce peatonal.',
  category: 'infraestructura',
  status: 'pending',
  priority: 'medium',
  latitude: -16.5,
  longitude: -68.13,
  createdAt: '2026-12-12T00:00:00Z',
  location: 'Centro',
};

beforeEach(() => {
  jest.resetAllMocks();
  jest.spyOn(require('react-native').AppState, 'addEventListener')
    .mockReturnValue({ remove: jest.fn() });
});
jest.setTimeout(15000);

test('sign-in trims the email and announces a failed attempt without clearing the fields', async () => {
  const navigate = jest.fn();
  login.mockRejectedValueOnce(new Error('connection failure'));
  render(<LoginScreen navigation={{ navigate }} />);
  expect(
    screen.getByRole('button', { name: 'Ingresar a Halo' })
  ).toBeDisabled();
  fireEvent.changeText(
    screen.getByLabelText('Correo electrónico'),
    '  example@example.test  '
  );
  fireEvent.changeText(screen.getByLabelText('Contraseña'), 'Clave123!');
  fireEvent.press(screen.getByLabelText('Mostrar contraseña'));
  expect(screen.getByLabelText('Ocultar contraseña')).toBeOnTheScreen();
  fireEvent.press(screen.getByRole('button', { name: 'Ingresar a Halo' }));
  await screen.findByRole('alert');
  expect(login).toHaveBeenCalledWith('example@example.test', 'Clave123!');
  expect(screen.getByLabelText('Correo electrónico')).toHaveProp(
    'value',
    '  example@example.test  '
  );
  fireEvent.press(screen.getByRole('button', { name: 'Crear una cuenta' }));
  expect(navigate).toHaveBeenCalledWith('Register');
});

test('registration requires valid data and advances to verification after a successful retry', async () => {
  const navigate = jest.fn();
  const goBack = jest.fn();
  register
    .mockRejectedValueOnce(new Error('unavailable'))
    .mockResolvedValueOnce({ verificationRequired: true });
  render(<RegisterScreen navigation={{ navigate, goBack }} />);
  fireEvent.changeText(screen.getByLabelText('Nombre'), ' Persona de prueba  ');
  fireEvent.changeText(
    screen.getByLabelText('Correo electrónico'),
    'correo-invalido'
  );
  fireEvent.changeText(screen.getByLabelText('Contraseña'), 'simple');
  expect(screen.getByText('Ingresa un correo válido.')).toBeOnTheScreen();
  expect(
    screen.getByText('La contraseña aún no cumple los requisitos.')
  ).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Crear cuenta' })).toBeDisabled();
  fireEvent.changeText(
    screen.getByLabelText('Correo electrónico'),
    ' persona@example.test '
  );
  fireEvent.changeText(screen.getByLabelText('Contraseña'), 'Clave123!');
  fireEvent.changeText(screen.getByLabelText('Zona de residencia'), ' Centro ');
  fireEvent.press(screen.getByRole('button', { name: 'Crear cuenta' }));
  await screen.findByRole('alert');
  expect(navigate).not.toHaveBeenCalled();
  fireEvent.press(screen.getByRole('button', { name: 'Crear cuenta' }));
  await waitFor(() =>
    expect(navigate).toHaveBeenCalledWith('VerifyEmail', {
      email: 'persona@example.test',
    })
  );
  expect(register).toHaveBeenLastCalledWith({
    name: 'Persona de prueba',
    email: 'persona@example.test',
    password: 'Clave123!',
    residenceZone: 'Centro',
  });
  fireEvent.press(
    screen.getByRole('button', { name: 'Volver al inicio de sesión' })
  );
  expect(goBack).toHaveBeenCalled();
});

test('My Reports retries and opens the selected report', () => {
  const navigate = jest.fn();
  const refresh = jest.fn();
  const loadMore = jest.fn();
  useMyReports.mockReturnValue({
    reports: [],
    error: 'Sin conexión',
    refresh,
    loadMore,
  });
  const view = render(<MyReportsScreen navigation={{ navigate }} />);
  fireEvent.press(screen.getByRole('button', { name: /Sin conexión.*Reintentar/ }));
  expect(refresh).toHaveBeenCalledTimes(1);
  useMyReports.mockReturnValue({
    reports: [report],
    error: 'No se pudo cargar más',
    refresh,
    loadMore,
  });
  view.rerender(<MyReportsScreen navigation={{ navigate }} />);
  fireEvent.press(screen.getByRole('button', { name: /No se pudo cargar más.*Reintentar/ }));
  expect(refresh).toHaveBeenCalledTimes(2);
  fireEvent.press(
    screen.getByLabelText('Abrir detalle de Bache en la avenida')
  );
  expect(navigate).toHaveBeenCalledWith('ReportDetail', {
    reportId: report.reportId,
  });
});

test('report detail retries a failed lookup and posts a comment on the recovered report', async () => {
  api.get
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValue({ data: { data: report } });
  api.post.mockResolvedValue({});
  render(
    <ReportDetailScreen
      navigation={{ navigate: jest.fn() }}
      route={{ params: { reportId: report.reportId } }}
    />
  );
  fireEvent.press(await screen.findByLabelText('Reintentar carga de reporte'));
  await screen.findByRole('header', { name: report.title });
  fireEvent.changeText(
    screen.getByLabelText('Comentario'),
    ' El bache sigue allí. '
  );
  fireEvent.press(screen.getByText('Enviar comentario'));
  await screen.findByText('Comentario enviado.');
  expect(api.post).toHaveBeenCalledWith('/reports/INC-01/comments', {
    comment: 'El bache sigue allí.',
  });
  expect(api.get).toHaveBeenLastCalledWith('/reports/INC-01', {
    params: { includeHistory: true },
  });
});
