import React, { useState } from 'react';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Text, TextInput, View } from 'react-native';
import { confirmEmail, resendEmailCode } from '../api/client';
import { HaloButton } from '../components/HaloButton';
import { useHaloStyles } from '../theme';
import type { AuthStackParamList } from '../types/navigation';

export function VerifyEmailScreen({
  route,
  navigation,
}: NativeStackScreenProps<AuthStackParamList, 'VerifyEmail'>) {
  const { ui, colors } = useHaloStyles(() => ({}));
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const { email } = route.params;

  async function submit(resend = false) {
    if (busy || (!resend && code.length !== 6)) return;
    setBusy(true);
    setMessage('');
    try {
      if (resend) {
        await resendEmailCode(email);
        setMessage('Si la cuenta está pendiente, recibirás un nuevo código.');
      } else {
        await confirmEmail(email, code);
        navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
      }
    } catch {
      setMessage(
        resend
          ? 'No se pudo solicitar otro código.'
          : 'Código inválido o vencido.'
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={{ padding: 20, gap: 12 }}>
      <Text accessibilityRole="header" style={ui.title}>
        Verificar correo
      </Text>
      <Text style={ui.body}>{'Ingresa el código enviado a ' + email}</Text>
      <TextInput
        accessibilityLabel="Código de verificación"
        placeholder="Código de 6 dígitos"
        placeholderTextColor={colors.muted}
        keyboardType="number-pad"
        autoComplete="one-time-code"
        maxLength={6}
        value={code}
        onChangeText={(value) => setCode(value.replace(/\D/g, ''))}
        style={ui.input}
      />
      {!!message && (
        <Text accessibilityRole="alert" style={ui.body}>
          {message}
        </Text>
      )}
      <HaloButton
        title="Confirmar correo"
        busy={busy}
        disabled={code.length !== 6}
        onPress={() => {
          void submit();
        }}
      />
      <HaloButton
        title="Reenviar código"
        secondary
        disabled={busy}
        onPress={() => {
          void submit(true);
        }}
      />
    </View>
  );
}
