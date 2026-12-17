import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useHaloStyles, type ThemeColors, type ThemeUI } from '../theme';
import { categories, STATUS_LABELS } from '../types/report';

const statuses = [
  'pending',
  'in_progress',
  'dispatched',
  'resolved',
  'cancelled',
];

type Props = {
  selectedStatuses: string[];
  selectedCategories: string[];
  onStatusesChange: (values: string[]) => void;
  onCategoriesChange: (values: string[]) => void;
};

export function FilterBar({
  selectedStatuses,
  selectedCategories,
  onStatusesChange,
  onCategoriesChange,
}: Props) {
  const { styles } = useHaloStyles(makeStyles);
  const toggle = (values: string[], value: string) =>
    values.includes(value)
      ? values.filter((item) => item !== value)
      : [...values, value];
  function group(
    options: readonly (readonly [string, string])[],
    selected: string[],
    onChange: (values: string[]) => void
  ) {
    return (
      <View style={styles.row}>
        {[['', 'Todos'] as const, ...options].map(([value, label]) => {
          const active = value
            ? selected.includes(value)
            : selected.length === 0;
          return (
            <Pressable
              key={value}
              accessibilityRole="button"
              accessibilityLabel={label}
              accessibilityState={{ selected: active }}
              onPress={() => onChange(value ? toggle(selected, value) : [])}
              style={[styles.chip, active && styles.active]}
            >
              <Text style={[styles.label, active && styles.activeLabel]}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    );
  }
  return (
    <View style={styles.group}>
      {group(
        statuses.map((status) => [status, STATUS_LABELS[status]] as const),
        selectedStatuses,
        onStatusesChange
      )}
      {group(categories, selectedCategories, onCategoriesChange)}
    </View>
  );
}

function makeStyles(colors: ThemeColors, _ui: ThemeUI) {
  return StyleSheet.create({
    group: { gap: 8 },
    row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: {
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 18,
      paddingHorizontal: 12,
      paddingVertical: 6,
      minHeight: 42,
      justifyContent: 'center',
    },
    active: {
      backgroundColor: colors.brandSurface,
      borderColor: colors.brandSurface,
    },
    label: { color: colors.secondary, fontSize: 12, fontWeight: '600' },
    activeLabel: { color: colors.onForest },
  });
}
