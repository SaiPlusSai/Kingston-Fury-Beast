import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import {
  Keyboard,
  Platform,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { BlurTargetView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassTabBar, glassTabs } from './GlassTabBar';
import { GlassInsetContext } from './GlassInsetContext';
import { api, type Client } from '../api/client';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import { ChatScreen } from '../screens/ChatScreen';
import { CreateReportScreen } from '../screens/CreateReportScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { useAuthStore } from '../store/useAuthStore';
import type { MainTabParamList } from '../types/navigation';
import { useHaloStyles, type ThemeColors, type ThemeUI } from '../theme';
import { MyReportsStack } from './MyReportsStack';

const Tab = createBottomTabNavigator<MainTabParamList>();

function ChatTabScreen() {
  const online = useNetworkStatus();
  const client = useMemo<Client>(
    () => ({
      token: () => useAuthStore.getState().session?.tokens.accessToken ?? '',
      refresh: async () => {
        await api.get('/auth/me');
        return useAuthStore.getState().session?.tokens.accessToken ?? '';
      },
    }),
    []
  );

  return <ChatScreen client={client} online={online} />;
}

export function MainTabs() {
  const { styles, colors } = useHaloStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const { fontScale } = useWindowDimensions();
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const targets = useRef(
    new Map<string, React.RefObject<React.ComponentRef<typeof View> | null>>()
  );
  const getTarget = useCallback((key: string) => {
    let target = targets.current.get(key);
    if (!target) {
      target = React.createRef<React.ComponentRef<typeof View>>();
      targets.current.set(key, target);
    }
    return target;
  }, []);
  useEffect(() => {
    const show = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      () => setKeyboardOpen(true)
    );
    const hide = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => setKeyboardOpen(false)
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  const bottom = Math.max(insets.bottom, 8) + 8;
  const height = Math.max(70, 48 + 18 * Math.min(fontScale, 2));
  const inset = keyboardOpen ? 0 : bottom + height;

  return (
    <GlassInsetContext.Provider value={inset}>
      <Tab.Navigator
        screenLayout={({ route, children }) => (
          <BlurTargetView ref={getTarget(route.key)} style={styles.scene}>
            {children}
          </BlurTargetView>
        )}
        tabBar={(props) =>
          keyboardOpen ? null : (
            <GlassTabBar
              {...props}
              target={getTarget(props.state.routes[props.state.index].key)}
              bottom={bottom}
              height={height}
            />
          )
        }
        initialRouteName="Home"
        screenOptions={({ route }) => {
          const title =
            route.name === 'MyReports'
              ? 'Mis Reportes'
              : glassTabs[route.name].label;

          return {
            title,
            headerTitle: () => (
              <View
                accessible
                accessibilityLabel={`Halo · ${title}`}
                style={styles.header}
              >
                <View style={styles.mark}>
                  <Ionicons
                    name="shield-outline"
                    size={17}
                    color={colors.onForest}
                  />
                </View>
                <Text style={styles.wordmark}>Halo</Text>
                <Text style={styles.headerTitle}>{title}</Text>
              </View>
            ),
            headerShadowVisible: false,
            headerTitleAlign: 'left',
          };
        }}
      >
        <Tab.Screen name="Home" component={HomeScreen} />
        <Tab.Screen
          name="MyReports"
          component={MyReportsStack}
          options={{ headerShown: false }}
        />
        <Tab.Screen name="CreateReport" component={CreateReportScreen} />
        <Tab.Screen name="Chat" component={ChatTabScreen} />
        <Tab.Screen name="Profile" component={ProfileScreen} />
      </Tab.Navigator>
    </GlassInsetContext.Provider>
  );
}

function makeStyles(colors: ThemeColors, _ui: ThemeUI) {
  return StyleSheet.create({
    header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    mark: {
      height: 31,
      width: 31,
      borderRadius: 9,
      backgroundColor: colors.brandSurface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    wordmark: {
      color: colors.forestDeep,
      fontSize: 21,
      fontWeight: '800',
      letterSpacing: -0.6,
    },
    headerTitle: {
      color: colors.secondary,
      fontSize: 13,
      fontWeight: '600',
      borderLeftWidth: 1,
      borderColor: colors.border,
      paddingLeft: 9,
    },
    scene: { flex: 1 },
  });
}
