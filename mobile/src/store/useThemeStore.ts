import { create } from 'zustand';

export type ThemeMode = 'light' | 'dark';
export const useThemeStore = create<{
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
}>((set) => ({
  mode: 'light',
  setMode: (mode) => set({ mode }),
}));
