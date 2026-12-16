import React, { useRef, useState } from 'react';
import {
  Button,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { login } from '../api/client';
import { useAuthStore } from '../store/useAuthStore';

// Restores the form from main inside the existing public navigation stack.
export function LoginScreen() {
  const notice = useAuthStore((state) => state.message);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const canSubmit = email.trim() !== '' && password !== '';

  async function signIn() {
    if (!canSubmit || submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError('');
    try {
      await login(email.trim(), password);
    } catch {
      setError(
        'No se pudo iniciar sesión. Verifica tus credenciales y la conexión.'
      );
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.form}>
        <Text accessibilityRole="header" style={styles.title}>
          HALO Mobile
        </Text>
        <TextInput
          autoCapitalize="none"
          keyboardType="email-address"
          accessibilityLabel="Correo electrónico"
          placeholder="Correo electrónico"
          placeholderTextColor="#A3B6CC"
          style={styles.input}
          value={email}
          onChangeText={setEmail}
          editable={!busy}
        />
        <TextInput
          secureTextEntry
          accessibilityLabel="Contraseña"
          placeholder="Contraseña"
          placeholderTextColor="#A3B6CC"
          style={styles.input}
          value={password}
          onChangeText={setPassword}
          editable={!busy}
        />
        <Button
          title={busy ? 'Ingresando…' : 'Iniciar sesión'}
          disabled={busy || !canSubmit}
          onPress={() => {
            void signIn();
          }}
        />
        {!!(error || notice) && (
          <Text accessibilityRole="alert" style={styles.error}>
            {error || notice}
          </Text>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0F172A', justifyContent: 'center' },
  form: { padding: 24, gap: 12 },
  title: { color: '#F8FAFC', fontSize: 25, fontWeight: '700' },
  input: {
    color: '#F8FAFC',
    backgroundColor: '#24324A',
    padding: 12,
    borderRadius: 8,
  },
  error: { color: '#FECACA' },
});
