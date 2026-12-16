import { StyleSheet } from 'react-native';

// Brand and surface colors from frontend/src/index.css. Darker greens keep
// labels and actions legible on the native light surfaces.
export const colors = {
  background: '#F8F6F1',
  surface: '#FFFFFF',
  inset: '#EFEFE7',
  forest: '#2F5D50',
  forestDeep: '#224840',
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

export const ui = StyleSheet.create({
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
