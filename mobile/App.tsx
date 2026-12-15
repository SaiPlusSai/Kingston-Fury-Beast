import React, { useEffect, useState } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import { StatusBar } from 'expo-status-bar';
import { RootNavigator } from './src/navigation/RootNavigator';

export default function App() {
  const [isStarting, setIsStarting] = useState(true);

  useEffect(() => {
    let active = true;
    const finishStartup = () => {
      if (active) setIsStarting(false);
    };

    void Ionicons.loadFont().then(finishStartup, finishStartup);

    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <StatusBar style="light" />
      <RootNavigator sessionStatus={isStarting ? 'loading' : 'signedOut'} />
    </>
  );
}
