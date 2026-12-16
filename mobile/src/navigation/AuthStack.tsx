import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { PendingScreen } from '../screens/PendingScreen';
import { useAuthStore } from '../store/useAuthStore';
import type { AuthStackParamList } from '../types/navigation';

const Stack = createNativeStackNavigator<AuthStackParamList>();

function LoginPlaceholder() {
  const message = useAuthStore((state) => state.message);
  return <PendingScreen notice={message} />;
}

export function AuthStack() {
  return (
    <Stack.Navigator initialRouteName="Login">
      <Stack.Screen
        name="Login"
        component={LoginPlaceholder}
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
