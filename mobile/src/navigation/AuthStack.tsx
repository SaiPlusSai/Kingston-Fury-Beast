import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { PendingScreen } from '../screens/PendingScreen';
import type { AuthStackParamList } from '../types/navigation';

const Stack = createNativeStackNavigator<AuthStackParamList>();

export function AuthStack() {
  return (
    <Stack.Navigator initialRouteName="Login">
      <Stack.Screen
        name="Login"
        component={PendingScreen}
        options={{ title: 'Iniciar sesión' }}
      />
      <Stack.Screen
        name="Register"
        component={PendingScreen}
        options={{ title: 'Crear cuenta' }}
      />
      <Stack.Screen
        name="VerifyEmail"
        component={PendingScreen}
        options={{ title: 'Verificar correo' }}
      />
    </Stack.Navigator>
  );
}
