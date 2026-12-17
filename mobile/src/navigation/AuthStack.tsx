import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { PendingScreen } from '../screens/PendingScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { RegisterScreen } from '../screens/RegisterScreen';
import type { AuthStackParamList } from '../types/navigation';

const Stack = createNativeStackNavigator<AuthStackParamList>();

export function AuthStack() {
  return (
    <Stack.Navigator initialRouteName="Login">
      <Stack.Screen
        name="Login"
        component={LoginScreen}
        options={{ title: 'Iniciar sesión', headerShown: false }}
      />
      <Stack.Screen
        name="Register"
        component={RegisterScreen}
        options={{ title: 'Crear cuenta', headerShown: false }}
      />
      <Stack.Screen
        name="VerifyEmail"
        component={PendingScreen}
        options={{ title: 'Verificar correo' }}
      />
    </Stack.Navigator>
  );
}
