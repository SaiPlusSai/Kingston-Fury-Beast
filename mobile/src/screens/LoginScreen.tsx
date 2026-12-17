import React, { useRef, useState } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { login } from '../api/client';
import { HaloButton } from '../components/HaloButton';
import { useAuthStore } from '../store/useAuthStore';
import { useHaloStyles, type ThemeColors, type ThemeUI } from '../theme';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { AuthStackParamList } from '../types/navigation';

export function LoginScreen({
  navigation,
}: NativeStackScreenProps<AuthStackParamList, 'Login'>) {
  const { styles, colors, ui } = useHaloStyles(makeStyles);

  const notice = useAuthStore((state) => state.message);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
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
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView
        style={styles.screen}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.hero}>
            <View style={styles.brand}>
              <Text style={styles.wordmark}>Halo</Text>
            </View>
            <Text accessibilityRole="header" style={styles.heroTitle}>
              Bienvenido de nuevo
            </Text>
            <Text style={styles.heroBody}>
              Reporta incidentes y mantente al tanto de tu zona.
            </Text>
          </View>

          <View style={styles.form}>
            <Text accessibilityRole="header" style={ui.title}>
              Iniciar sesión
            </Text>
            {!!(error || notice) && (
              <Text accessibilityRole="alert" style={styles.error}>
                {error || notice}
              </Text>
            )}
            <View style={styles.field}>
              <Text style={styles.label}>Correo electrónico</Text>
              <View style={styles.inputRow}>
                <TextInput
                  autoCapitalize="none"
                  autoComplete="email"
                  autoCorrect={false}
                  keyboardType="email-address"
                  accessibilityLabel="Correo electrónico"
                  placeholder="tu@correo.com"
                  placeholderTextColor={colors.muted}
                  style={styles.input}
                  value={email}
                  onChangeText={setEmail}
                  editable={!busy}
                />
              </View>
            </View>
            <View style={styles.field}>
              <Text style={styles.label}>Contraseña</Text>
              <View style={styles.inputRow}>
                <TextInput
                  autoCapitalize="none"
                  autoComplete="current-password"
                  autoCorrect={false}
                  secureTextEntry={!showPassword}
                  accessibilityLabel="Contraseña"
                  placeholder="••••••••"
                  placeholderTextColor={colors.muted}
                  style={styles.input}
                  value={password}
                  onChangeText={setPassword}
                  editable={!busy}
                  returnKeyType="go"
                  onSubmitEditing={() => {
                    void signIn();
                  }}
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
                  }
                  onPress={() => setShowPassword((value) => !value)}
                  style={styles.passwordToggle}
                >
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    color={colors.forest}
                    size={22}
                  />
                </Pressable>
              </View>
            </View>
            <HaloButton
              title={busy ? 'Ingresando…' : 'Ingresar a Halo'}
              disabled={!canSubmit}
              busy={busy}
              onPress={() => {
                void signIn();
              }}
            />
            <Text
              accessibilityRole="button"
              style={styles.registerLink}
              onPress={() => navigation.navigate('Register')}
            >
              Crear una cuenta
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function makeStyles(colors: ThemeColors, _ui: ThemeUI) {
  return StyleSheet.create({
    registerLink: {
      color: colors.forest,
      textAlign: 'center',
      fontWeight: '700',
      paddingVertical: 8,
    },
    screen: { flex: 1, backgroundColor: colors.background },
    content: {
      flexGrow: 1,
      justifyContent: 'center',
      alignSelf: 'center',
      width: '100%',
      maxWidth: 540,
      padding: 18,
      gap: 14,
    },
    hero: {
      paddingVertical: 20,
      gap: 12,
    },
    ring: {
      position: 'absolute',
      width: 216,
      height: 216,
      borderRadius: 108,
      borderWidth: 1,
      borderColor: '#FFFFFF28',
      top: -106,
      right: -55,
    },
    innerRing: {
      position: 'absolute',
      width: 176,
      height: 176,
      borderRadius: 88,
      borderWidth: 1,
      borderColor: '#D6A66366',
      top: -86,
      right: -35,
    },
    brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    mark: {
      width: 42,
      height: 42,
      borderRadius: 13,
      backgroundColor: colors.brandSurface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    wordmark: {
      color: colors.forestDeep,
      fontSize: 22,
      fontWeight: '800',
      letterSpacing: -0.5,
    },
    heroTitle: {
      color: colors.text,
      fontSize: 32,
      lineHeight: 37,
      fontWeight: '800',
      letterSpacing: -1,
    },
    accent: { color: colors.accent },
    heroBody: { color: colors.secondary, fontSize: 16, lineHeight: 23 },
    form: { gap: 17 },
    field: { gap: 6 },
    label: { color: colors.text, fontSize: 14, fontWeight: '700' },
    inputRow: {
      minHeight: 52,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 9,
      paddingLeft: 12,
      paddingRight: 4,
      borderRadius: 12,
      borderColor: colors.controlBorder,
      borderWidth: 1,
      backgroundColor: colors.background,
    },
    input: {
      flex: 1,
      minWidth: 0,
      minHeight: 48,
      color: colors.text,
      fontSize: 15,
    },
    passwordToggle: {
      width: 44,
      height: 44,
      alignItems: 'center',
      justifyContent: 'center',
    },
    error: {
      color: colors.danger,
      backgroundColor: colors.dangerTint,
      borderRadius: 10,
      padding: 10,
    },
  });
}
