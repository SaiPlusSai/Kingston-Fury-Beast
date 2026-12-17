import React from 'react';
import { useHaloStyles, type ThemeColors, type ThemeUI } from '../theme';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

export function SplashScreen() {
  const { styles, colors } = useHaloStyles(makeStyles);

  return (
    <View style={styles.container}>
      <Text accessibilityRole="header" style={styles.title}>
        HALO Mobile
      </Text>
      <ActivityIndicator
        size="large"
        color={colors.primary}
        accessibilityLabel="Cargando HALO"
      />
    </View>
  );
}

function makeStyles(colors: ThemeColors, _ui: ThemeUI) {
  return StyleSheet.create({
    container: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 20,
      backgroundColor: colors.background,
    },
    title: {
      color: colors.primary,
      fontSize: 28,
      fontWeight: '700',
      textAlign: 'center',
    },
  });
}
