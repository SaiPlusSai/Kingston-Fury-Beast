import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

export function TypingIndicator() {
  return (
    <View style={styles.row} accessibilityLiveRegion="polite">
      <ActivityIndicator />
      <Text style={styles.text}>HALO está escribiendo…</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  text: { color: '#b4c9de' },
});
