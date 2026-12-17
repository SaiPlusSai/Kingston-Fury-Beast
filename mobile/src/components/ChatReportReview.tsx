import React, { useEffect, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { TextReportDraft } from '../chat/reportDraft';
import {
  isInLaPaz,
  searchDraftPlaces,
  type PlaceCandidate,
} from '../chat/resolveDraftLocation';
import type { Coordinates } from '../api/dashboard';
import { useUserLocation } from '../hooks/useUserLocation';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import { useReportSubmission } from '../hooks/useReportSubmission';
import { useAuthStore } from '../store/useAuthStore';
import { useHaloTheme } from '../theme';
import { CategorySelector } from './CategorySelector';
import { LocationPicker } from './LocationPicker';

type Props = {
  draft: TextReportDraft;
  onCancel: () => void;
  onFinish: (message: string) => void;
};

export function ChatReportReview({ draft, onCancel, onFinish }: Props) {
  const { colors } = useHaloTheme();
  const userId = useAuthStore((s) => s.session?.user.userId);
  const online = useNetworkStatus();
  const { run, sending } = useReportSubmission(userId ?? '');
  const { locate } = useUserLocation({ automatic: false });
  const [title, setTitle] = useState(draft.title);
  const [description, setDescription] = useState(draft.description);
  const [category, setCategory] = useState(draft.category);
  const [address, setAddress] = useState(draft.location);
  const [point, setPoint] = useState<Coordinates>();
  const [places, setPlaces] = useState<PlaceCandidate[]>([]);
  const [mapOpen, setMapOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const version = useRef(0);
  const submitting = useRef(false);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  );

  async function lookup(value: string, current: boolean) {
    clearTimeout(searchTimer.current);
    const request = ++version.current;
    setPoint(undefined);
    setPlaces([]);
    setNotice('');
    setBusy(true);
    try {
      if (current) {
        const gps = await locate();
        if (request !== version.current) return;
        if (gps && isInLaPaz(gps)) {
          setPoint(gps);
          setAddress('Mi ubicación actual');
          setMapOpen(true);
          setNotice('Ubicación GPS. Revisa el pin antes de enviar.');
        } else
          setNotice(
            'No se obtuvo una ubicación en La Paz. Escribe una referencia o elige el punto en el mapa.'
          );
      } else if (value.trim()) {
        const found = await searchDraftPlaces(value);
        if (request !== version.current) return;
        setPlaces(found);
        if (found[0]) {
          setPoint({
            latitude: found[0].latitude,
            longitude: found[0].longitude,
          });
          setMapOpen(true);
          setNotice(
            'Resultado aproximado. Elige el lugar correcto o ajusta el pin.'
          );
        } else
          setNotice(
            'No encontramos esa referencia en La Paz. Puedes colocar el pin en el mapa.'
          );
      }
    } finally {
      if (request === version.current) setBusy(false);
    }
  }

  useEffect(() => {
    // Synchronize an externally supplied chat reference with the editable field.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAddress(draft.location);
    setMapOpen(false);
    void lookup(draft.location, draft.useCurrentLocation);
    return () => {
      version.current += 1;
      clearTimeout(searchTimer.current);
    };
    // A new chat reference replaces the previous location lookup.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft.id, draft.location, draft.useCurrentLocation]);

  async function confirm() {
    if (submitting.current || busy) return;
    if (
      !userId ||
      title.trim().length < 5 ||
      description.trim().length < 20 ||
      !point ||
      !isInLaPaz(point)
    ) {
      setNotice(
        'Completa el título, una descripción de al menos 20 caracteres y un punto en La Paz.'
      );
      return;
    }
    submitting.current = true;
    try {
      const result = await run(
        {
          ...point,
          title: title.trim(),
          description: description.trim(),
          category,
          ...(address.trim() ? { location: address.trim() } : {}),
        },
        [],
        online
      );
      if (result.status === 'sent')
        onFinish('Reporte enviado. Código: ' + result.reportId);
      else if (result.status === 'queued')
        onFinish(
          'Reporte guardado en este dispositivo. Puedes reintentar el envío desde Crear reporte.'
        );
      else setNotice('La sesión cambió. Inicia sesión antes de enviar.');
    } catch {
      setNotice(
        'No se pudo guardar el reporte. Revisa tu sesión e inténtalo de nuevo.'
      );
    } finally {
      submitting.current = false;
    }
  }

  const field = {
    color: colors.text,
    backgroundColor: colors.surface,
    borderColor: colors.controlBorder,
  };
  return (
    <View
      style={[
        styles.card,
        { borderColor: colors.border, backgroundColor: colors.background },
      ]}
    >
      <Text
        accessibilityRole="header"
        style={[styles.title, { color: colors.text }]}
      >
        Revisar reporte
      </Text>
      <ScrollView
        style={styles.scroll}
        keyboardShouldPersistTaps="handled"
        nestedScrollEnabled
      >
        <Text style={{ color: colors.secondary }}>Título</Text>
        <TextInput
          accessibilityLabel="Título del reporte"
          value={title}
          onChangeText={setTitle}
          maxLength={100}
          style={[styles.field, field]}
        />
        <Text style={{ color: colors.secondary }}>Descripción</Text>
        <TextInput
          accessibilityLabel="Descripción del reporte"
          value={description}
          onChangeText={setDescription}
          maxLength={1000}
          multiline
          style={[styles.field, field]}
        />
        <CategorySelector
          value={category}
          disabled={sending}
          onChange={setCategory}
        />
        <Text style={{ color: colors.secondary }}>Referencia en La Paz</Text>
        <TextInput
          accessibilityLabel="Referencia de ubicación"
          value={address}
          maxLength={200}
          placeholder="Av. del Poeta, cerca del teleférico"
          placeholderTextColor={colors.muted}
          onChangeText={(value) => {
            version.current += 1;
            clearTimeout(searchTimer.current);
            setAddress(value);
            setPoint(undefined);
            setPlaces([]);
            setBusy(false);
            setNotice('');
            if (value.trim().length >= 3) {
              searchTimer.current = setTimeout(
                () => void lookup(value, false),
                900
              );
            }
          }}
          style={[styles.field, field]}
        />
        <View style={styles.actions}>
          <Action
            label="Buscar ubicación"
            onPress={() => void lookup(address, false)}
            disabled={busy || !address.trim()}
          />
          <Action
            label="Usar mi GPS"
            onPress={() => void lookup('Mi ubicación actual', true)}
            disabled={busy}
          />
          <Action
            label={mapOpen ? 'Ocultar mapa' : 'Ajustar en mapa'}
            onPress={() => setMapOpen(!mapOpen)}
          />
        </View>
        {places.map((place, index) => (
          <Action
            key={index}
            label={
              (point?.latitude === place.latitude &&
              point?.longitude === place.longitude
                ? '✓ '
                : '') + place.label
            }
            onPress={() => {
              setPoint({
                latitude: place.latitude,
                longitude: place.longitude,
              });
              setMapOpen(true);
            }}
          />
        ))}
        {mapOpen && (
          <LocationPicker
            value={point}
            disabled={sending}
            onChange={(next) => {
              version.current += 1;
              setBusy(false);
              if (isInLaPaz(next)) {
                setPoint(next);
                setPlaces([]);
                setNotice('Pin ajustado.');
              } else setNotice('Elige un punto dentro de La Paz.');
            }}
          />
        )}
        {point && (
          <Text style={{ color: colors.secondary }}>
            Pin seleccionado · {point.latitude.toFixed(5)},{' '}
            {point.longitude.toFixed(5)}
          </Text>
        )}
        {(busy || !!notice) && (
          <Text
            accessibilityLiveRegion="polite"
            style={{ color: colors.secondary }}
          >
            {busy ? 'Buscando ubicación…' : notice}
          </Text>
        )}
      </ScrollView>
      <View style={styles.actions}>
        <Action
          label={sending ? 'Enviando…' : 'Confirmar y enviar'}
          onPress={() => void confirm()}
          disabled={sending || busy}
        />
        <Action
          label="Cancelar reporte"
          onPress={onCancel}
          disabled={sending}
        />
      </View>
    </View>
  );
}

function Action({
  label,
  onPress,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  const { colors } = useHaloTheme();
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.action,
        { borderColor: colors.controlBorder, opacity: disabled ? 0.5 : 1 },
      ]}
    >
      <Text style={{ color: colors.forestDeep, fontWeight: '600' }}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    maxHeight: '57%',
    flexShrink: 1,
    borderWidth: 1,
    borderRadius: 16,
    padding: 12,
    gap: 8,
    marginBottom: 8,
  },
  title: { fontSize: 19, fontWeight: '700' },
  scroll: { flexGrow: 0 },
  field: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    minHeight: 44,
    fontSize: 16,
    marginBottom: 8,
  },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  action: {
    minHeight: 44,
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
  },
});
