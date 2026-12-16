import React from 'react';
import { colors } from '../theme';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

export function TypingIndicator({ name }: { name: string }) {
  return (
    <View style={styles.row} accessibilityLiveRegion="polite">
      <ActivityIndicator />
      <Text style={styles.text}>{name} está escribiendo…</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  text: { color: colors.secondary },
});
