import React from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { CreateReportScreen } from '../screens/CreateReportScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { PendingScreen } from '../screens/PendingScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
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
      <Tab.Screen name="Chat" component={PendingScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}
