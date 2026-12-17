import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useHaloTheme } from '../theme';
import { categories, type ReportInput } from '../services/offlineSyncService';

type Props = {
  value?: ReportInput['category'];
  disabled: boolean;
  error?: string;
  onChange: (value: ReportInput['category']) => void;
};
export function CategorySelector({ value, disabled, error, onChange }: Props) {
  const { colors } = useHaloTheme();
  const [open, setOpen] = useState(false);
  const label = categories.find(([code]) => code === value)?.[1];
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ color: colors.text, fontWeight: '600' }}>Categoría</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Elegir categoría"
        disabled={disabled}
        onPress={() => setOpen(true)}
        style={[
          styles.field,
          {
            borderColor: error ? colors.danger : colors.controlBorder,
            backgroundColor: colors.surface,
          },
        ]}
      >
        <Text
          style={{ color: label ? colors.text : colors.muted, fontSize: 16 }}
        >
          {label ?? 'Selecciona una categoría'}
        </Text>
        <Text style={{ color: colors.forestDeep }}>Cambiar</Text>
      </Pressable>
      {!!error && (
        <Text accessibilityRole="alert" style={{ color: colors.danger }}>
          {error}
        </Text>
      )}
      <Modal
        visible={open}
        animationType="slide"
        onRequestClose={() => setOpen(false)}
      >
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
          <View style={styles.header}>
            <Text
              accessibilityRole="header"
              style={[styles.title, { color: colors.text }]}
            >
              Categoría
            </Text>
            <Pressable
              accessibilityRole="button"
              style={styles.action}
              onPress={() => setOpen(false)}
            >
              <Text style={{ color: colors.forestDeep }}>Cerrar</Text>
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={{ paddingHorizontal: 20 }}>
            {categories.map(([code, text]) => (
              <Pressable
                key={code}
                accessibilityRole="radio"
                accessibilityLabel={text}
                accessibilityState={{ checked: code === value }}
                style={[styles.option, { borderColor: colors.border }]}
                onPress={() => {
                  onChange(code);
                  setOpen(false);
                }}
              >
                <Text style={{ color: colors.text, fontSize: 16 }}>{text}</Text>
                {code === value && (
                  <Text style={{ color: colors.forestDeep }}>Seleccionada</Text>
                )}
              </Pressable>
            ))}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </View>
  );
}
const styles = StyleSheet.create({
  field: {
    minHeight: 50,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  header: {
    paddingHorizontal: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: { fontSize: 26, fontWeight: '700' },
  action: { minHeight: 48, justifyContent: 'center' },
  option: {
    minHeight: 54,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
