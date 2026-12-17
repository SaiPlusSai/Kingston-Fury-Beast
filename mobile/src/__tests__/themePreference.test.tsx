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

test('critical labels, inputs and error messages meet WCAG AA text contrast', () => {
  const luminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((start) => {
      const s = parseInt(hex.slice(start, start + 2), 16) / 255;
      return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const { result } = renderHook(() => useHaloTheme());
  try {
    for (const mode of ['light', 'dark'] as const) {
      act(() => useThemeStore.getState().setMode(mode));
      const palette = result.current.colors;
      for (const [text, background] of [
        [palette.text, palette.surface],
        [palette.secondary, palette.background],
        [palette.muted, palette.surface],
        [palette.danger, palette.dangerTint],
        [palette.surface, palette.forest],
      ]) {
        const levels = [luminance(text), luminance(background)];
        const contrast =
          (Math.max(...levels) + 0.05) / (Math.min(...levels) + 0.05);
        expect(contrast).toBeGreaterThanOrEqual(4.5);
      }
    }
  } finally {
    act(() => useThemeStore.getState().setMode('light'));
  }
});
