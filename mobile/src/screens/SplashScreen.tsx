import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

export function SplashScreen() {
  return (
    <View style={styles.container}>
      <Text accessibilityRole="header" style={styles.title}>
        HALO Mobile
      </Text>
      <ActivityIndicator
        size="large"
        color="#38BDF8"
        accessibilityLabel="Cargando HALO"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
    backgroundColor: '#0F172A',
  },
  title: {
    color: '#38BDF8',
    fontSize: 28,
    fontWeight: '700',
    textAlign: 'center',
  },
});
