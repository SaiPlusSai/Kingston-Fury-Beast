import React from 'react';
import { DarkTheme, NavigationContainer } from '@react-navigation/native';
import { SplashScreen } from '../screens/SplashScreen';
import type { SessionStatus } from '../types/navigation';
import { AuthStack } from './AuthStack';
import { MainTabs } from './MainTabs';

export function RootNavigator({
  sessionStatus,
}: {
  sessionStatus: SessionStatus;
}) {
  if (sessionStatus === 'loading') {
    return <SplashScreen />;
  }

  return (
    <NavigationContainer key={sessionStatus} theme={DarkTheme}>
      {sessionStatus === 'signedIn' ? <MainTabs /> : <AuthStack />}
    </NavigationContainer>
  );
}
