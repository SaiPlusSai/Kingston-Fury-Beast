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
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen
        name="MyReportsList"
        component={MyReportsScreen}
        options={{ title: 'Mis Reportes', headerShown: false }}
      />
      <Stack.Screen
        name="ReportDetail"
        component={ReportDetailScreen}
        options={{ title: 'Detalle del Reporte' }}
      />
    </Stack.Navigator>
  );
}
