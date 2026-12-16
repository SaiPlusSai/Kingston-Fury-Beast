import React from 'react';
import { DarkTheme, NavigationContainer } from '@react-navigation/native';
import { SplashScreen } from '../screens/SplashScreen';
import { flushPendingNotificationTarget } from '../services/notificationRouter';
import type { SessionStatus } from '../types/navigation';
import { AuthStack } from './AuthStack';
import { MainTabs } from './MainTabs';
import { navigationRef } from './navigationRef';

export function RootNavigator({
  sessionStatus,
}: {
  sessionStatus: SessionStatus;
}) {
  if (sessionStatus === 'loading') {
    return <SplashScreen />;
  }

  return (
    <NavigationContainer
      key={sessionStatus}
      ref={navigationRef}
      theme={DarkTheme}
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
