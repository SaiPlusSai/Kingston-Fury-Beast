import NetInfo, { type NetInfoState } from '@react-native-community/netinfo';
import { useEffect, useState } from 'react';

export function hasNetwork(state: NetInfoState) {
  return state.isConnected === true && state.isInternetReachable !== false;
}

export function useNetworkStatus() {
  const [online, setOnline] = useState(false);
  useEffect(
    () => NetInfo.addEventListener((state) => setOnline(hasNetwork(state))),
    []
  );
  return online;
}
