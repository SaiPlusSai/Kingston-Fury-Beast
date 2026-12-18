/// <reference types="jest" />
/// <reference types="node" />

import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { AppState } from 'react-native';
import * as Location from 'expo-location';
import { NavigationContext } from '@react-navigation/native';
import type { Client } from '../api/client';
import { ChatScreen } from '../screens/ChatScreen';
import { MessageBubble } from '../components/MessageBubble';
import { useChatStore } from '../store/useChatStore';

jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');
jest.mock('expo-crypto', () => ({
  randomUUID: () =>
    jest
      .requireActual<typeof import('node:crypto')>('node:crypto')
      .randomUUID(),
}));
jest.mock('../api/client', () => ({ wsUrl: 'wss://test.example/dev' }));
jest.mock('expo-location', () => ({
  Accuracy: { High: 4 },
  requestForegroundPermissionsAsync: jest.fn(),
  hasServicesEnabledAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
}));
jest.mock('../components/ChatReportReview', () => ({
  ChatReportReview: ({
    draft,
  }: {
    draft: { title: string; location: string };
  }) => {
    const { Text } =
      jest.requireActual<typeof import('react-native')>('react-native');
    return <Text>{'Revisión: ' + draft.title + ' | ' + draft.location}</Text>;
  },
}));

test('keeps the composer visible and hides quick actions while editing', () => {
  const client = { token: () => '', refresh: async () => '' };
  const { unmount } = render(<ChatScreen client={client} online={false} />);
  const input = screen.getByLabelText('Mensaje');
  expect(
    screen.getByRole('button', { name: 'Reportar incidente' })
  ).toBeTruthy();
  fireEvent(input, 'focus');
  expect(screen.getByLabelText('Mensaje')).toBeTruthy();
  expect(
    screen.queryByRole('button', { name: 'Reportar incidente' })
  ).toBeNull();
  fireEvent(input, 'blur');
  expect(
    screen.getByRole('button', { name: 'Reportar incidente' })
  ).toBeTruthy();
  unmount();
});

test('quick actions prepare a report from text without sending it', () => {
  const navigate = jest.fn();
  const navigation = {
    navigate,
    isFocused: () => true,
    addListener: () => () => undefined,
  } as unknown as NonNullable<React.ContextType<typeof NavigationContext>>;
  const client = { token: () => '', refresh: async () => '' };
  const { unmount } = render(
    <NavigationContext.Provider value={navigation}>
      <ChatScreen client={client} online={false} />
    </NavigationContext.Provider>
  );
  fireEvent.press(screen.getByRole('button', { name: 'Reportar incidente' }));
  expect(screen.getByText(/Cuéntame qué ocurrió/)).toBeTruthy();
  fireEvent.changeText(
    screen.getByLabelText('Mensaje'),
    'Pasó un accidente en mi ubicación actual entre dos autos'
  );
  fireEvent.press(screen.getByRole('button', { name: 'Enviar mensaje' }));
  expect(navigate).not.toHaveBeenCalled();
  expect(screen.getByText(/Revisión: Accidente/)).toBeTruthy();
  unmount();
  useChatStore.getState().reset();
});

test('guides a report through category, description and location', () => {
  const client = { token: () => '', refresh: async () => '' };
  const { unmount } = render(<ChatScreen client={client} online={false} />);
  try {
    fireEvent.press(screen.getByRole('button', { name: 'Reportar incidente' }));
    fireEvent.press(screen.getByRole('button', { name: 'Accidente' }));
    expect(screen.getByText(/Paso 2 de 4/)).toBeTruthy();
    fireEvent.changeText(
      screen.getByLabelText('Mensaje'),
      'Dos automóviles chocaron y obstruyen la vía.'
    );
    fireEvent.press(screen.getByRole('button', { name: 'Enviar mensaje' }));
    expect(screen.getByText(/Paso 3 de 4/)).toBeTruthy();
    fireEvent.press(
      screen.getByRole('button', { name: 'Usar mi ubicación actual' })
    );
    expect(screen.getByText(/Revisión: Dos automóviles/)).toBeTruthy();
  } finally {
    unmount();
    useChatStore.getState().reset();
  }
});

test('allows switching from guided reporting to free text and cancelling', () => {
  const client = { token: () => '', refresh: async () => '' };
  const { unmount } = render(<ChatScreen client={client} online={false} />);
  try {
    fireEvent.press(screen.getByRole('button', { name: 'Reportar incidente' }));
    fireEvent.press(
      screen.getByRole('button', { name: 'Escribir libremente' })
    );
    fireEvent.changeText(
      screen.getByLabelText('Mensaje'),
      'Hay un bache peligroso en la plaza San Francisco'
    );
    fireEvent.press(screen.getByRole('button', { name: 'Enviar mensaje' }));
    expect(screen.getByText(/Revisión: Bache/)).toBeTruthy();
  } finally {
    unmount();
    useChatStore.getState().reset();
  }
});

test('asks for missing details when a natural request only names the incident', () => {
  const client = { token: () => '', refresh: async () => '' };
  const { unmount } = render(<ChatScreen client={client} online={false} />);
  try {
    fireEvent.changeText(
      screen.getByLabelText('Mensaje'),
      'Quiero reportar un accidente'
    );
    fireEvent.press(screen.getByRole('button', { name: 'Enviar mensaje' }));
    expect(screen.getByText(/Paso 2 de 4/)).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Atrás' }));
    expect(screen.getByRole('button', { name: 'Accidente' })).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.getByText('Borrador cancelado.')).toBeTruthy();
  } finally {
    unmount();
    useChatStore.getState().reset();
  }
});

test('opens an editable partial draft instead of repeating the same prompt', () => {
  const navigate = jest.fn();
  const navigation = {
    navigate,
    isFocused: () => true,
    addListener: () => () => undefined,
  } as unknown as NonNullable<React.ContextType<typeof NavigationContext>>;
  const client = { token: () => '', refresh: async () => '' };
  const description =
    'Un árbol cayó sobre un vehículo frente al mercado central.';
  const { unmount } = render(
    <NavigationContext.Provider value={navigation}>
      <ChatScreen client={client} online={false} />
    </NavigationContext.Provider>
  );
  fireEvent.press(screen.getByRole('button', { name: 'Reportar incidente' }));
  fireEvent.changeText(screen.getByLabelText('Mensaje'), description);
  fireEvent.press(screen.getByRole('button', { name: 'Enviar mensaje' }));

  expect(navigate).not.toHaveBeenCalled();
  expect(
    screen.getByText(/Revisión: Un árbol cayó sobre un vehículo/)
  ).toBeTruthy();
  expect(
    screen.queryByText(/Indica qué incidente ocurrió y una referencia/)
  ).toBeNull();
  unmount();
  useChatStore.getState().reset();
});

test('makes assistant formatting readable without changing what the citizen typed', () => {
  const text =
    '### Estado\n****\n* **Reporte #REP-ABC**\n- _En revisión_\n[Detalle](https://example.com)';
  const view = render(
    <MessageBubble message={{ id: 'bot', sender: 'bot', text }} />
  );
  expect(
    screen.getByText(
      'Estado\n\n• Reporte #REP-ABC\n• En revisión\nDetalle (https://example.com)'
    )
  ).toBeTruthy();
  view.rerender(
    <MessageBubble
      message={{ id: 'user', sender: 'user', text: 'Mi texto **literal**' }}
    />
  );
  expect(screen.getByText('Mi texto **literal**')).toBeTruthy();
});

class MockSocket {
  static OPEN = 1;
  static instances: MockSocket[] = [];
  readyState = 0;
  send = jest.fn();
  onopen?: () => void;
  onmessage?: (message: { data: string }) => void;
  onclose?: () => void;

  constructor(
    readonly url: string,
    readonly protocols: undefined,
    readonly options: unknown
  ) {
    MockSocket.instances.push(this);
  }

  open() {
    this.readyState = 1;
    this.onopen?.();
  }
  close() {
    this.readyState = 3;
    this.onclose?.();
  }
  receive(frame: unknown) {
    this.onmessage?.({ data: JSON.stringify(frame) });
  }
}

test('authenticates, handles quick replies, GPS and heartbeat, and retains history after reconnection', async () => {
  jest.useFakeTimers();
  const originalSocket = globalThis.WebSocket;
  const previousState = AppState.currentState;
  AppState.currentState = 'active';
  globalThis.WebSocket = MockSocket as unknown as typeof WebSocket;
  const client = {
    token: () => 'test-token',
    refresh: jest.fn(async () => 'refreshed'),
  } as unknown as Client;
  try {
    const { unmount } = render(<ChatScreen client={client} online />);
    const first = MockSocket.instances[0];
    expect(first.url).toBe('wss://test.example/dev');
    expect(first.options).toEqual({
      headers: { Authorization: 'Bearer test-token' },
    });
    act(() => first.open());
    fireEvent.press(screen.getByText('Ayuda'));
    expect(first.send).toHaveBeenCalledWith(
      JSON.stringify({ action: 'sendMessage', text: 'Ayuda' })
    );
    expect(screen.getByText('Kuntur está escribiendo…')).toBeTruthy();
    act(() =>
      first.receive({
        type: 'message',
        text: 'Opciones disponibles',
        suggestedActions: ['Consultar estado'],
      })
    );
    expect(screen.getByText('Opciones disponibles')).toBeTruthy();
    fireEvent.press(screen.getByText('Consultar estado'));
    expect(first.send).toHaveBeenLastCalledWith(
      JSON.stringify({ action: 'sendMessage', text: 'Consultar estado' })
    );
    act(() =>
      first.receive({ type: 'message', text: 'Indica tu código de reporte' })
    );
    act(() => jest.advanceTimersByTime(30000));
    expect(first.send).toHaveBeenLastCalledWith(
      JSON.stringify({ action: 'ping' })
    );
    act(() => first.receive({ type: 'pong' }));
    act(() => first.close());
    act(() => {
      jest.advanceTimersByTime(1500);
    });
    const second = MockSocket.instances[1];
    act(() => second.open());
    expect(screen.getByText('Opciones disponibles')).toBeTruthy();
    expect(screen.getByText('Asistente conectado')).toBeTruthy();
    jest.mocked(Location.requestForegroundPermissionsAsync).mockResolvedValue({
      granted: true,
    } as Location.LocationPermissionResponse);
    jest.mocked(Location.hasServicesEnabledAsync).mockResolvedValue(true);
    jest.mocked(Location.getCurrentPositionAsync).mockResolvedValue({
      coords: { latitude: -16.5, longitude: -68.13 },
    } as Location.LocationObject);
    act(() =>
      second.receive({
        type: 'message',
        text: '¿Dónde ocurrió?',
        suggestedActions: ['Usar mi ubicación'],
      })
    );
    await act(async () => {
      fireEvent.press(screen.getByText('Usar mi ubicación'));
    });
    expect(second.send).toHaveBeenLastCalledWith(
      JSON.stringify({
        action: 'sendMessage',
        text: 'GPS: [-16.500000, -68.130000]',
      })
    );
    unmount();
  } finally {
    globalThis.WebSocket = originalSocket;
    AppState.currentState = previousState;
    useChatStore.getState().reset();
    jest.useRealTimers();
  }
});

test('switches between Kuntur and Zeo while keeping prior replies attributed to their author', () => {
  const client = { token: () => '', refresh: async () => '' };
  const { unmount } = render(<ChatScreen client={client} online={false} />);
  try {
    expect(screen.getByText('¿En qué puedo ayudarte?')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Elegir asistente' }));
    fireEvent.press(screen.getByRole('radio', { name: 'Zeo' }));
    expect(screen.getByText('Zeo')).toBeTruthy();

    act(() => useChatStore.getState().append('Consulta recibida.', 'bot'));
    fireEvent.press(screen.getByRole('button', { name: 'Elegir asistente' }));
    fireEvent.press(screen.getByRole('radio', { name: 'Kuntur' }));
    expect(useChatStore.getState().mascot).toBe('kuntur');
    expect(screen.getByText('Consulta recibida.')).toBeTruthy();
    expect(
      useChatStore
        .getState()
        .messages.find(({ text }) => text === 'Consulta recibida.')?.mascot
    ).toBe('zeo');
  } finally {
    unmount();
    useChatStore.getState().reset();
  }
});
