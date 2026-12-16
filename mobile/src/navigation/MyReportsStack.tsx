import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { MyReportsScreen } from '../screens/MyReportsScreen';
import { ReportDetailScreen } from '../screens/ReportDetailScreen';
import type { MyReportsStackParamList } from '../types/navigation';

const Stack = createNativeStackNavigator<MyReportsStackParamList>();

export function MyReportsStack() {
  return (
    <Stack.Navigator
      initialRouteName="MyReportsList"
      screenOptions={{
        headerStyle: { backgroundColor: '#0F172A' },
        headerTintColor: '#F8FAFC',
      }}
    >
      <Stack.Screen
        name="MyReportsList"
        component={MyReportsScreen}
        options={{ title: 'Mis Reportes' }}
      />
      <Stack.Screen
        name="ReportDetail"
        component={ReportDetailScreen}
        options={{ title: 'Detalle del Reporte' }}
      />
    </Stack.Navigator>
  );
}
