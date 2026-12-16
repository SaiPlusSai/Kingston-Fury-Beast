import React from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { HomeScreen } from '../screens/HomeScreen';
import { CreateReportScreen } from '../screens/CreateReportScreen';
import { PendingScreen } from '../screens/PendingScreen';
import type { MainTabParamList } from '../types/navigation';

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
    title: 'Mis reportes',
    activeIcon: 'list-circle',
    inactiveIcon: 'list-circle-outline',
  },
  CreateReport: {
    title: 'Nuevo reporte',
    activeIcon: 'add-circle',
    inactiveIcon: 'add-circle-outline',
  },
  Chat: {
    title: 'Chat',
    activeIcon: 'chatbubbles',
    inactiveIcon: 'chatbubbles-outline',
  },
  Profile: {
    title: 'Perfil',
    activeIcon: 'person-circle',
    inactiveIcon: 'person-circle-outline',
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
      <Tab.Screen name="MyReports" component={PendingScreen} />
      <Tab.Screen name="CreateReport" component={CreateReportScreen} />
      <Tab.Screen name="Chat" component={PendingScreen} />
      <Tab.Screen name="Profile" component={PendingScreen} />
    </Tab.Navigator>
  );
}
