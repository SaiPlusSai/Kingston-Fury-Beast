import React, { useMemo } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StyleSheet, Text, View } from 'react-native';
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

type IconName = React.ComponentProps<typeof Ionicons>['name'];
const tabOptions: Record<
  keyof MainTabParamList,
  { title: string; activeIcon: IconName; inactiveIcon: IconName }
> = {
  Home: {
    title: 'Inicio',
    activeIcon: 'home',
    inactiveIcon: 'home-outline',
  },
  MyReports: {
    title: 'Mis Reportes',
    activeIcon: 'document-text',
    inactiveIcon: 'document-text-outline',
  },
  CreateReport: {
    title: 'Reportar',
    activeIcon: 'add-circle',
    inactiveIcon: 'add-circle-outline',
  },
  Chat: {
    title: 'Chat',
    activeIcon: 'chatbubble-ellipses',
    inactiveIcon: 'chatbubble-ellipses-outline',
  },
  Profile: {
    title: 'Perfil',
    activeIcon: 'person',
    inactiveIcon: 'person-outline',
  },
};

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

  return (
    <Tab.Navigator
      initialRouteName="Home"
      screenOptions={({ route }) => {
        const { title, activeIcon, inactiveIcon } = tabOptions[route.name];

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
                  color={colors.surface}
                />
              </View>
              <Text style={styles.wordmark}>Halo</Text>
              <Text style={styles.headerTitle}>{title}</Text>
            </View>
          ),
          headerShadowVisible: false,
          headerTitleAlign: 'left',
          tabBarAccessibilityLabel: title,
          tabBarLabel: route.name === 'MyReports' ? 'Reportes' : title,
          tabBarStyle: styles.tabBar,
          tabBarLabelStyle: styles.tabLabel,
          tabBarActiveTintColor: colors.surface,
          tabBarInactiveTintColor: colors.onForest,
          tabBarIcon: ({ color, focused }) => (
            <View
              style={[
                styles.tabIcon,
                focused && styles.activeIcon,
                route.name === 'CreateReport' && styles.reportIcon,
              ]}
            >
              <Ionicons
                name={focused ? activeIcon : inactiveIcon}
                color={
                  route.name === 'CreateReport' ? colors.forestDeep : color
                }
                size={21}
              />
            </View>
          ),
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
  );
}

function makeStyles(colors: ThemeColors, _ui: ThemeUI) {
  return StyleSheet.create({
    header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    mark: {
      height: 31,
      width: 31,
      borderRadius: 9,
      backgroundColor: colors.forest,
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
    tabBar: {
      backgroundColor: colors.forest,
      borderTopWidth: 0,
      minHeight: 62,
    },
    tabLabel: { fontSize: 11, fontWeight: '700' },
    tabIcon: {
      width: 43,
      minHeight: 27,
      borderRadius: 11,
      alignItems: 'center',
      justifyContent: 'center',
    },
    activeIcon: { backgroundColor: colors.forestDeep },
    reportIcon: { backgroundColor: colors.accent },
  });
}
