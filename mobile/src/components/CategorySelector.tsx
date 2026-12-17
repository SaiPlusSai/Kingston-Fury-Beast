import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useHaloStyles, type ThemeColors, type ThemeUI } from '../theme';
import { categories, type ReportInput } from '../services/offlineSyncService';

type Props = {
  value?: ReportInput['category'];
  disabled: boolean;
  error?: string;
  onChange: (value: ReportInput['category']) => void;
};

export function CategorySelector({ value, disabled, error, onChange }: Props) {
  const { styles } = useHaloStyles(makeStyles);

  return (
    <View style={styles.group}>
      <Text style={styles.label}>Categoría</Text>
      <View accessibilityRole="radiogroup" style={styles.options}>
        {categories.map(([code, label]) => (
          <Pressable
            key={code}
            accessibilityRole="radio"
            accessibilityState={{ checked: value === code, disabled }}
            disabled={disabled}
            onPress={() => onChange(code)}
            style={[
              styles.option,
              value === code && styles.selected,
              error && styles.invalid,
            ]}
          >
            <Text style={styles.label}>{label}</Text>
          </Pressable>
        ))}
      </View>
      {error && (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      )}
    </View>
  );
}

function makeStyles(colors: ThemeColors, _ui: ThemeUI) {
  return StyleSheet.create({
    group: { gap: 8 },
    options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    option: {
      backgroundColor: colors.surface,
      borderColor: colors.controlBorder,
      borderWidth: 1,
      borderRadius: 8,
      padding: 12,
    },
    selected: { backgroundColor: colors.greenTint, borderColor: colors.forest },
    invalid: { borderColor: colors.danger },
    label: { color: colors.text, fontWeight: '700' },
    error: { color: colors.danger },
  });
}
