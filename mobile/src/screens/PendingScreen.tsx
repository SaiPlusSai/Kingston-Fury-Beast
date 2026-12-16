import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@react-navigation/native';

export function PendingScreen({ notice }: { notice?: string | null } = {}) {
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      {notice && (
        <Text
          accessibilityRole="alert"
          style={[styles.message, { color: colors.text }]}
        >
          {notice}
        </Text>
      )}
      <Text style={[styles.message, { color: colors.text }]}>
        Esta sección estará disponible próximamente.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  message: {
    fontSize: 16,
    textAlign: 'center',
  },
});
