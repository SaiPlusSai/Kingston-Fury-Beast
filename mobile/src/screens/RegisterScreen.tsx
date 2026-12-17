import React, { useRef, useState } from 'react';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { register } from '../api/client';
import { HaloButton } from '../components/HaloButton';
import { useHaloStyles, type ThemeColors, type ThemeUI } from '../theme';
import type { AuthStackParamList } from '../types/navigation';

export function RegisterScreen({
  navigation,
}: NativeStackScreenProps<AuthStackParamList, 'Register'>) {
  const { styles, ui, colors } = useHaloStyles(makeStyles);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [zone, setZone] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const validPassword =
    password.length >= 8 &&
    password.length <= 128 &&
    /[A-Z]/.test(password) &&
    /\d/.test(password) &&
    /[^\w\s]/.test(password);
  const validName = name.trim().length >= 2 && name.trim().length <= 100;

  async function submit() {
    if (
      !validName ||
      !validEmail ||
      !validPassword ||
      zone.trim().length < 2 ||
      submitting.current
    )
      return;
    submitting.current = true;
    setBusy(true);
    setError('');
    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        password,
        residenceZone: zone.trim(),
      });
      navigation.navigate('VerifyEmail', { email: email.trim() });
    } catch {
      setError('No se pudo crear la cuenta. Revisa los datos y tu conexión.');
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView
        style={styles.screen}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <Text accessibilityRole="header" style={ui.title}>
            Crear cuenta
          </Text>
          <Text style={ui.body}>
            Regístrate como ciudadano para acceder a Halo.
          </Text>
          <TextInput
            accessibilityLabel="Nombre"
            placeholder="Nombre"
            placeholderTextColor={colors.muted}
            value={name}
            onChangeText={setName}
            maxLength={100}
            style={ui.input}
            editable={!busy}
          />
          <TextInput
            accessibilityLabel="Correo electrónico"
            placeholder="Correo electrónico"
            placeholderTextColor={colors.muted}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            style={ui.input}
            editable={!busy}
          />
          {!!email && !validEmail && (
            <Text style={styles.error}>Ingresa un correo válido.</Text>
          )}
          <TextInput
            accessibilityLabel="Zona de residencia"
            placeholder="Zona de residencia"
            placeholderTextColor={colors.muted}
            value={zone}
            onChangeText={setZone}
            maxLength={100}
            style={ui.input}
            editable={!busy}
          />
          <TextInput
            accessibilityLabel="Contraseña"
            placeholder="Contraseña"
            placeholderTextColor={colors.muted}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
            maxLength={128}
            style={ui.input}
            editable={!busy}
          />
          <Text style={ui.body}>
            Usa 8 caracteres o más, una mayúscula, un número y un símbolo.
          </Text>
          {!!password && !validPassword && (
            <Text style={styles.error}>
              La contraseña aún no cumple los requisitos.
            </Text>
          )}
          {!!error && (
            <Text accessibilityRole="alert" style={styles.error}>
              {error}
            </Text>
          )}
          <HaloButton
            title="Crear cuenta"
            busy={busy}
            disabled={
              !validName ||
              !validEmail ||
              !validPassword ||
              zone.trim().length < 2
            }
            onPress={() => {
              void submit();
            }}
          />
          <Text
            accessibilityRole="button"
            onPress={() => navigation.goBack()}
            style={styles.link}
          >
            Volver al inicio de sesión
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function makeStyles(colors: ThemeColors, _ui: ThemeUI) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    content: { padding: 20, gap: 14 },
    error: { color: colors.danger },
    link: { color: colors.forest, fontWeight: '700', paddingVertical: 12 },
  });
}
