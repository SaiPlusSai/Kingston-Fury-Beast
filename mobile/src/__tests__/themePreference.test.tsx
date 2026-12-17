import React from 'react';
import { act, render, renderHook, screen } from '@testing-library/react-native';
import { HaloButton } from '../components/HaloButton';
import { useThemeStore } from '../store/useThemeStore';
import { colors, useHaloTheme } from '../theme';
jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');

test('appearance changes the shared palette and rendered controls', () => {
  const { result } = renderHook(() => useHaloTheme());
  render(<HaloButton title="Guardar" onPress={() => undefined} />);
  expect(result.current.colors.background).toBe(colors.background);
  act(() => useThemeStore.getState().setMode('dark'));
  expect(result.current.mode).toBe('dark');
  expect(result.current.colors.background).not.toBe(colors.background);
  expect(screen.getByText('Guardar')).toBeTruthy();
  act(() => useThemeStore.getState().setMode('light'));
});
