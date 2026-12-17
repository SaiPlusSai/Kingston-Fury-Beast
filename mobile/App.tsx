import React, { useEffect, useRef, useState } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import { StatusBar } from 'expo-status-bar';
import { Linking, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ForegroundNotificationToast } from './src/components/ForegroundNotificationToast';
import { RootNavigator } from './src/navigation/RootNavigator';
import {
  flushPendingNotificationTarget,
  parseNotificationTarget,
  routeNotificationTarget,
} from './src/services/notificationRouter';
import {
  attachNotificationListeners,
  registerPushTokenForCurrentUser,
} from './src/services/notificationService';
import { useAuthStore } from './src/store/useAuthStore';
import { useNotificationStore } from './src/store/useNotificationStore';
import { useHaloTheme } from './src/theme';
import { restoreThemePreference } from './src/services/themePreference';

export default function App() {
  const { colors, mode } = useHaloTheme();
  const [isStarting, setIsStarting] = useState(true);
  const loading = useAuthStore((state) => state.loading);
  const session = useAuthStore((state) => state.session);
  const restore = useAuthStore((state) => state.restore);
  const currentUserId = session?.user.userId ?? null;
  const prevUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    const finishStartup = () => {
      if (active) setIsStarting(false);
    };

    void Ionicons.loadFont().then(finishStartup, finishStartup);
    void restore();
    void restoreThemePreference().catch(() => undefined);
    const detachNotifications = attachNotificationListeners();

    void Linking.getInitialURL()
      .then((initialUrl) => {
        if (!initialUrl) return;
        const target = parseNotificationTarget({ url: initialUrl });
        if (target) routeNotificationTarget(target);
      })
      .catch(() => undefined);

    const urlSubscription = Linking.addEventListener('url', ({ url }) => {
      const target = parseNotificationTarget({ url });
      if (target) routeNotificationTarget(target);
    });

    return () => {
      active = false;
      detachNotifications();
      urlSubscription.remove();
    };
  }, [restore]);

  useEffect(() => {
    if (loading) return;
    const previousUserId = prevUserIdRef.current;

    if (
      previousUserId !== null &&
      (currentUserId === null || currentUserId !== previousUserId)
    ) {
      useNotificationStore.getState().reset();
    }

    prevUserIdRef.current = currentUserId;

    if (!isStarting && currentUserId) {
      flushPendingNotificationTarget();
      void registerPushTokenForCurrentUser().catch(() => undefined);
    }
  }, [isStarting, loading, currentUserId]);

  const sessionStatus =
    isStarting || loading ? 'loading' : session ? 'signedIn' : 'signedOut';

  return (
    <SafeAreaProvider>
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
        <RootNavigator sessionStatus={sessionStatus} />
        <ForegroundNotificationToast />
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
