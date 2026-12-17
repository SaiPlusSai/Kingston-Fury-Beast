import React from 'react';
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  GuideProvider,
  useGuideMenu,
  useSectionGuide,
} from '../guidance/GuideProvider';
import { Pressable, Text } from 'react-native';

jest.mock('../hooks/useScreenActive', () => ({ useScreenActive: () => true }));
function HomeGuide() {
  useSectionGuide('home');
  const open = useGuideMenu();
  return (
    <Pressable onPress={() => open?.('menu')}>
      <Text>Ayuda</Text>
    </Pressable>
  );
}
test('offers guidance once and allows replay from the menu', async () => {
  await AsyncStorage.clear();
  render(
    <GuideProvider userId="test">
      <HomeGuide />
    </GuideProvider>
  );
  await waitFor(() => expect(screen.getByText('Tu resumen')).toBeTruthy());
  fireEvent.press(screen.getByText('Siguiente'));
  expect(screen.getByText('Explora el mapa')).toBeTruthy();
  fireEvent.press(screen.getByText('Omitir'));
  await waitFor(() => expect(AsyncStorage.setItem).toHaveBeenCalled());
  fireEvent.press(screen.getByText('Ayuda'));
  fireEvent.press(screen.getByText('Inicio y mapa'));
  expect(screen.getByText('Tu resumen')).toBeTruthy();
});
