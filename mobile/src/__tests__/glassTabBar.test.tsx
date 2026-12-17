import React from 'react';
import { View } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { GlassTabBar, tabPosition } from '../navigation/GlassTabBar';

jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');
jest.mock('expo-blur', () => ({ BlurView: 'BlurView' }));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: 'LinearGradient' }));

test('drag follows the finger and stays within the tabs', () => {
  expect(tabPosition(1, 25, 50, 5)).toBe(1.5);
  expect(tabPosition(1, -200, 50, 5)).toBe(0);
  expect(tabPosition(3, 200, 50, 5)).toBe(4);
  expect(tabPosition(2, 10, 0, 5)).toBe(2);
});

test('tabs expose labels and selection and respect prevented navigation', () => {
  const emit = jest.fn().mockReturnValue({ defaultPrevented: true });
  const navigate = jest.fn();
  const props = {
    state: {
      index: 0,
      routes: [
        { key: 'home', name: 'Home' },
        { key: 'reports', name: 'MyReports' },
      ],
    },
    navigation: { emit, navigate },
  } as unknown as BottomTabBarProps;
  render(
    <GlassTabBar
      {...props}
      target={React.createRef<React.ComponentRef<typeof View>>()}
      bottom={16}
      height={70}
    />
  );
  expect(
    screen.getByRole('tab', { name: 'Inicio' }).props.accessibilityState
      .selected
  ).toBe(true);
  fireEvent.press(screen.getByRole('tab', { name: 'Reportes' }));
  expect(emit).toHaveBeenCalledWith({
    type: 'tabPress',
    target: 'reports',
    canPreventDefault: true,
  });
  expect(navigate).not.toHaveBeenCalled();
  emit.mockReturnValue({ defaultPrevented: false });
  fireEvent.press(screen.getByRole('tab', { name: 'Reportes' }));
  expect(navigate).toHaveBeenCalledWith('MyReports', undefined);
});
