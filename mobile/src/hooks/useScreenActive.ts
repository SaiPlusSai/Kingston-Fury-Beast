import { useCallback, useContext, useSyncExternalStore } from 'react';
import { NavigationContext } from '@react-navigation/native';
import { AppState } from 'react-native';

export function useScreenActive() {
  const navigation = useContext(NavigationContext);
  const subscribeFocus = useCallback(
    (notify: () => void) => {
      if (!navigation) return () => undefined;
      const focus = navigation.addListener('focus', notify);
      const blur = navigation.addListener('blur', notify);
      return () => {
        focus();
        blur();
      };
    },
    [navigation]
  );
  const getFocus = useCallback(
    () => navigation?.isFocused() ?? true,
    [navigation]
  );
  const focused = useSyncExternalStore(subscribeFocus, getFocus, getFocus);
  const subscribeApp = useCallback((notify: () => void) => {
    const sub = AppState.addEventListener('change', notify);
    return () => sub.remove();
  }, []);
  const getForeground = useCallback(
    () =>
      AppState.currentState !== 'background' &&
      AppState.currentState !== 'inactive',
    []
  );
  const foreground = useSyncExternalStore(
    subscribeApp,
    getForeground,
    getForeground
  );
  return focused && foreground;
}
