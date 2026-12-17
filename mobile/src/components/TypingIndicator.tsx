import React from 'react';
import { useHaloStyles, type ThemeColors, type ThemeUI } from '../theme';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

export function TypingIndicator({ name }: { name: string }) {
  const { styles } = useHaloStyles(makeStyles);

  return (
    <View style={styles.row} accessibilityLiveRegion="polite">
      <ActivityIndicator />
      <Text style={styles.text}>{name} está escribiendo…</Text>
    </View>
  );
}

function makeStyles(colors: ThemeColors, _ui: ThemeUI) {
  return StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    text: { color: colors.secondary },
  });
}
