import React from 'react';
import { render, screen } from '@testing-library/react-native';
import { SummaryCards } from '../src/components/dashboard/SummaryCards';

jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');
jest.mock('react-native', () => ({
  ActivityIndicator: 'ActivityIndicator',
  ScrollView: 'ScrollView',
  StyleSheet: { create: (styles) => styles, flatten: (style) => style },
  Text: 'Text',
  TextInput: 'TextInput',
  View: 'View',
  Switch: 'Switch',
  Modal: 'Modal',
  Image: 'Image',
  Pressable: 'Pressable',
  useWindowDimensions: () => ({ width: 390, fontScale: 1 }),
  Platform: { OS: 'android' },
}));

test('distinguishes a real zero count from requests that are loading or failed', () => {
  render(
    <SummaryCards
      active={{ state: 'ready', data: 0 }}
      today={{ state: 'loading' }}
      alerts={{ state: 'error' }}
    />
  );
  expect(screen.getByText('Mis reportes activos')).toBeTruthy();
  expect(screen.getByText('0')).toBeTruthy();
  expect(
    screen.getByLabelText('Cargando Incidentes cercanos hoy')
  ).toBeTruthy();
  expect(screen.getByText('No disponible')).toBeTruthy();
});
