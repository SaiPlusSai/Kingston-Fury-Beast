import React, { useMemo } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { api, type Client } from '../api/client';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import { ChatScreen } from '../screens/ChatScreen';
import { CreateReportScreen } from '../screens/CreateReportScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { useAuthStore } from '../store/useAuthStore';
import type { MainTabParamList } from '../types/navigation';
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
    [],
  );

  return <ChatScreen client={client} online={online} />;
}

export function MainTabs() {
  return (
    <Tab.Navigator
      initialRouteName="Home"
      screenOptions={({ route }) => {
        const { title, activeIcon, inactiveIcon } = tabOptions[route.name];

        return {
          title,
          tabBarAccessibilityLabel: title,
          tabBarIcon: ({ color, focused, size }) => (
            <Ionicons
              name={focused ? activeIcon : inactiveIcon}
              color={color}
              size={size}
            />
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
