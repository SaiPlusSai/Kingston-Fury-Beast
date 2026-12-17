import * as SecureStore from 'expo-secure-store';
import { useThemeStore, type ThemeMode } from '../store/useThemeStore';

const key = 'halo.mobile.theme';
export async function restoreThemePreference() {
  const mode = await SecureStore.getItemAsync(key);
  if (mode === 'light' || mode === 'dark')
    useThemeStore.getState().setMode(mode);
}
export async function saveThemePreference(mode: ThemeMode) {
  await SecureStore.setItemAsync(key, mode);
  useThemeStore.getState().setMode(mode);
}
