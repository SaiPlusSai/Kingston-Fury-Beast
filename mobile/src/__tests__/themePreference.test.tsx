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

function contrast(a: string, b: string) {
  const luminance = (hex: string) => {
    const channels = [1, 3, 5].map((offset) => {
      const value = parseInt(hex.slice(offset, offset + 2), 16) / 255;
      return value <= 0.04045
        ? value / 12.92
        : ((value + 0.055) / 1.055) ** 2.4;
    });
    return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
  };
  const values = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

test('both palettes keep text legible on surfaces and brand controls', () => {
  const { result } = renderHook(() => useHaloTheme());
  for (const mode of ['light', 'dark'] as const) {
    act(() => useThemeStore.getState().setMode(mode));
    const palette = result.current.colors;
    expect(contrast(palette.text, palette.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(palette.secondary, palette.surface)).toBeGreaterThanOrEqual(
      4.5
    );
    expect(
      contrast(palette.onForest, palette.brandSurface)
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      contrast(palette.onForest, palette.brandSurfaceDeep)
    ).toBeGreaterThanOrEqual(4.5);
  }
  act(() => useThemeStore.getState().setMode('light'));
});
