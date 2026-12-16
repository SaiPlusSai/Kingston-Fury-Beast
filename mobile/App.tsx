import React, { useEffect, useState } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import { StatusBar } from 'expo-status-bar';
import { RootNavigator } from './src/navigation/RootNavigator';
import { useAuthStore } from './src/store/useAuthStore';

export default function App() {
  const [isStarting, setIsStarting] = useState(true);
  const loading = useAuthStore((state) => state.loading);
  const session = useAuthStore((state) => state.session);
  const restore = useAuthStore((state) => state.restore);

  useEffect(() => {
    let active = true;
    const finishStartup = () => {
      if (active) setIsStarting(false);
    };

    void Ionicons.loadFont().then(finishStartup, finishStartup);
    void restore();

    return () => {
      active = false;
    };
  }, [restore]);

  const sessionStatus =
    isStarting || loading ? 'loading' : session ? 'signedIn' : 'signedOut';

  return (
    <>
      <StatusBar style="light" />
      <RootNavigator sessionStatus={sessionStatus} />
    </>
  );
}
