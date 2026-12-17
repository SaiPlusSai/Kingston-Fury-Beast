import React from 'react';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { SplashScreen } from '../screens/SplashScreen';
import { flushPendingNotificationTarget } from '../services/notificationRouter';
import type { SessionStatus } from '../types/navigation';
import { AuthStack } from './AuthStack';
import { MainTabs } from './MainTabs';
import { navigationRef } from './navigationRef';
import { useHaloTheme } from '../theme';

export function RootNavigator({
  sessionStatus,
}: {
  sessionStatus: SessionStatus;
}) {
  const { colors, mode } = useHaloTheme();
  const navigationTheme = {
    ...DefaultTheme,
    dark: mode === 'dark',
    colors: {
      ...DefaultTheme.colors,
      background: colors.background,
      card: colors.surface,
      primary: colors.primary,
      text: colors.text,
      border: colors.border,
      notification: colors.danger,
    },
  };
  if (sessionStatus === 'loading') {
    return <SplashScreen />;
  }

  return (
    <NavigationContainer
      key={sessionStatus}
      ref={navigationRef}
      theme={navigationTheme}
      onReady={() => {
        if (sessionStatus === 'signedIn') {
          flushPendingNotificationTarget();
        }
      }}
    >
      {sessionStatus === 'signedIn' ? <MainTabs /> : <AuthStack />}
    </NavigationContainer>
  );
}
