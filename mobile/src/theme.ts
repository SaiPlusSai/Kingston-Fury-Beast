import { StyleSheet } from 'react-native';
import { useMemo } from 'react';
import { useThemeStore } from './store/useThemeStore';

// Brand and surface colors from frontend/src/index.css. Darker greens keep
// labels and actions legible on the native light surfaces.
export const colors = {
  background: '#F8F6F1',
  surface: '#FFFFFF',
  inset: '#EFEFE7',
  forest: '#2F5D50',
  forestDeep: '#224840',
  brandSurface: '#2F5D50',
  brandSurfaceDeep: '#224840',
  primary: '#3A7D57',
  greenTint: '#E8F5ED',
  onForest: '#E8F5F0',
  accent: '#D6A663',
  amber: '#85541F',
  amberTint: '#FEF3DF',
  text: '#1F2937',
  secondary: '#52615C',
  muted: '#616B64',
  border: '#E1E2D8',
  controlBorder: '#C9D0C5',
  danger: '#A63E2E',
  dangerTint: '#FEF2EF',
} as const;

export type ThemeColors = { [Key in keyof typeof colors]: string };

const darkColors: ThemeColors = {
  background: '#141B21',
  surface: '#202A32',
  inset: '#29353E',
  forest: '#91CEAF',
  forestDeep: '#B3E2C8',
  brandSurface: '#285343',
  brandSurfaceDeep: '#1E4035',
  primary: '#91CEAF',
  greenTint: '#263F35',
  onForest: '#F0F7F3',
  accent: '#D6A663',
  amber: '#F1C780',
  amberTint: '#493823',
  text: '#EFF4F5',
  secondary: '#C0CED1',
  muted: '#A7B7BD',
  border: '#37464E',
  controlBorder: '#52646B',
  danger: '#FFAB98',
  dangerTint: '#492B26',
};

function createUI(colors: ThemeColors) {
  return StyleSheet.create({
    card: {
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 20,
    },
    input: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.controlBorder,
      borderRadius: 12,
      color: colors.text,
      minHeight: 48,
      paddingHorizontal: 13,
      paddingVertical: 10,
      fontSize: 15,
    },
    title: {
      color: colors.text,
      fontSize: 28,
      fontWeight: '800',
      letterSpacing: -0.7,
    },
    section: {
      color: colors.text,
      fontSize: 19,
      fontWeight: '700',
      letterSpacing: -0.25,
    },
    body: { color: colors.secondary, fontSize: 14, lineHeight: 21 },
  });
}

export const ui = createUI(colors);
export type ThemeUI = ReturnType<typeof createUI>;
const darkUI = createUI(darkColors);

export function useHaloTheme() {
  const mode = useThemeStore((state) => state.mode);
  return mode === 'dark'
    ? { colors: darkColors, ui: darkUI, mode }
    : { colors, ui, mode };
}

export function useHaloStyles<T>(
  makeStyles: (colors: ThemeColors, ui: ThemeUI) => T
) {
  const { colors, ui, mode } = useHaloTheme();
  const styles = useMemo(
    () => makeStyles(colors, ui),
    [makeStyles, colors, ui]
  );
  return { colors, ui, styles, mode };
}
