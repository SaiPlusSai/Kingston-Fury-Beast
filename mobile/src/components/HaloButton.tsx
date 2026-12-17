import React, { type ComponentProps } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { useHaloStyles, type ThemeColors, type ThemeUI } from '../theme';

export function HaloButton({
  title,
  accessibilityLabel,
  onPress,
  icon,
  disabled = false,
  busy = false,
  secondary = false,
}: {
  title: string;
  accessibilityLabel?: string;
  onPress: () => void;
  icon?: ComponentProps<typeof Ionicons>['name'];
  disabled?: boolean;
  busy?: boolean;
  secondary?: boolean;
}) {
  const { styles, colors } = useHaloStyles(makeStyles);

  const inactive = disabled || busy;
  const foreground = secondary ? colors.forestDeep : colors.onForest;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: inactive, busy }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        secondary && styles.secondary,
        (pressed || inactive) && styles.dimmed,
      ]}
    >
      {busy ? <ActivityIndicator color={foreground} /> : null}
      <Text style={[styles.label, { color: foreground }]}>{title}</Text>
      {!busy && icon ? (
        <Ionicons name={icon} color={foreground} size={19} />
      ) : null}
    </Pressable>
  );
}

function makeStyles(colors: ThemeColors, _ui: ThemeUI) {
  return StyleSheet.create({
    button: {
      minHeight: 48,
      paddingHorizontal: 14,
      paddingVertical: 11,
      borderRadius: 13,
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'row',
      gap: 8,
      backgroundColor: colors.brandSurface,
    },
    secondary: {
      backgroundColor: colors.greenTint,
      borderWidth: 1,
      borderColor: colors.controlBorder,
    },
    dimmed: { opacity: 0.7 },
    label: {
      flexShrink: 1,
      fontSize: 15,
      fontWeight: '700',
      textAlign: 'center',
    },
  });
}
