import React, { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  cleanLocationReference,
  parseReportDraft,
  type TextReportDraft,
} from '../chat/reportDraft';
import {
  matchesPlaceReference,
  searchDraftPlaces,
  type PlaceCandidate,
} from '../chat/resolveDraftLocation';
import type { Coordinates } from '../api/dashboard';
import { useUserLocation } from '../hooks/useUserLocation';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import { useReportSubmission } from '../hooks/useReportSubmission';
import { useAuthStore } from '../store/useAuthStore';
import { categories } from '../types/report';
import { useHaloTheme } from '../theme';
import { CategorySelector } from './CategorySelector';
import { IncidentLocationMap, isValidMapPoint } from './IncidentLocationMap';
import { EvidenceAttachments } from './EvidenceAttachments';
import {
  pickPhoto,
  removePhoto,
  PHOTO_LIMIT,
  type Evidence,
} from '../services/mediaService';

type Props = {
  draft: TextReportDraft;
  onCancel: () => void;
  onFinish: (message: string) => void;
};

function hasAdditionalDetails(description: string, title: string) {
  const words = (value: string) =>
    value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter(
        (word) =>
          word &&
          ![
            'quiero',
            'reportar',
            'un',
            'una',
            'el',
            'la',
            'de',
            'del',
            'en',
          ].includes(word)
      );
  const titleWords = new Set(words(title));
  return words(description).some((word) => !titleWords.has(word));
}

export function ChatReportReview({ draft, onCancel, onFinish }: Props) {
  const { colors } = useHaloTheme();
  const userId = useAuthStore((s) => s.session?.user.userId);
  const online = useNetworkStatus();
  const { run, sending } = useReportSubmission(userId ?? '');
  const { locate } = useUserLocation({ automatic: false });
  const inferred = parseReportDraft(draft.description, draft.id, true);
  const categoryLabel = categories.find(([key]) => key === draft.category)?.[1];
  const sourceLocation =
    draft.location ||
    (!draft.useCurrentLocation ? (inferred?.location ?? '') : '');
  const [title, setTitle] = useState(
    draft.title === categoryLabel
      ? (inferred?.title ?? draft.title)
      : draft.title
  );
  const [description, setDescription] = useState(
    draft.title === categoryLabel
      ? (inferred?.description ?? draft.description)
      : draft.description
  );
  const [category, setCategory] = useState(draft.category);
  const [address, setAddress] = useState(sourceLocation);
  const [point, setPoint] = useState<Coordinates>();
  const [referencePoint, setReferencePoint] = useState<Coordinates>();
  const [selectedLabel, setSelectedLabel] = useState('');
  const [places, setPlaces] = useState<PlaceCandidate[]>([]);
  const [editing, setEditing] = useState(!draft.category);
  const [mapOpen, setMapOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [photos, setPhotos] = useState<Evidence[]>([]);
  const [photoChoice, setPhotoChoice] = useState<'ask' | 'attach' | 'skip'>(
    'ask'
  );
  const [picking, setPicking] = useState(false);
  const photosRef = useRef<Evidence[]>([]);
  const pickingRef = useRef(false);
  const mounted = useRef(true);
  const version = useRef(0);
  const submitting = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      void Promise.all(
        photosRef.current.map((photo) => removePhoto(photo.uri))
      );
      photosRef.current = [];
    };
  }, []);

  async function attachPhoto(source: 'camera' | 'library') {
    if (pickingRef.current || photosRef.current.length >= PHOTO_LIMIT) return;
    pickingRef.current = true;
    setPicking(true);
    try {
      const photo = await pickPhoto(source);
      if (!photo) return;
      if (!mounted.current) {
        void removePhoto(photo.uri);
        return;
      }
      photosRef.current = [...photosRef.current, photo];
      setPhotos(photosRef.current);
    } catch {
      if (mounted.current)
        setNotice(
          'No se pudo adjuntar la foto. Revisa los permisos e inténtalo de nuevo.'
        );
    } finally {
      pickingRef.current = false;
      if (mounted.current) setPicking(false);
    }
  }

  function removeAttachment(photo: Evidence) {
    photosRef.current = photosRef.current.filter(
      (item) => item.uri !== photo.uri
    );
    setPhotos(photosRef.current);
    void removePhoto(photo.uri);
  }

  function skipPhotos() {
    const previous = photosRef.current;
    photosRef.current = [];
    setPhotos([]);
    setPhotoChoice('skip');
    void Promise.all(previous.map((photo) => removePhoto(photo.uri)));
  }

  async function lookup(value: string, current: boolean) {
    clearTimeout(timer.current);
    const request = ++version.current;
    setPoint(undefined);
    setReferencePoint(undefined);
    setSelectedLabel('');
    setPlaces([]);
    setNotice('');
    setBusy(true);
    try {
      if (current) {
        const gps = await locate();
        if (request !== version.current) return;
        if (gps && isValidMapPoint(gps)) {
          setReferencePoint(gps);
          setAddress('Mi ubicación actual');
          setNotice('Coloca y confirma el pin en el minimapa.');
        } else
          setNotice(
            'No se obtuvo tu ubicación. Elige un punto en el minimapa.'
          );
      } else if (value.trim()) {
        const found = await searchDraftPlaces(value);
        if (request !== version.current) return;
        setPlaces(found);
        const exact = found.filter((place) =>
          matchesPlaceReference(value, place.label)
        );
        if (exact.length === 1) {
          setReferencePoint({
            latitude: exact[0].latitude,
            longitude: exact[0].longitude,
          });
          setNotice(
            'Referencia encontrada. Coloca el pin en el punto del incidente.'
          );
        } else
          setNotice(
            found.length
              ? 'La coincidencia es aproximada. Revisa las opciones o ajusta el pin.'
              : 'No encontramos una coincidencia. Coloca el pin en el mapa.'
          );
      }
    } finally {
      if (request === version.current) setBusy(false);
    }
  }

  useEffect(() => {
    // Synchronize a new location supplied in the conversation.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAddress(sourceLocation);
    setMapOpen(draft.openMap ?? false);
    void lookup(sourceLocation, draft.useCurrentLocation);
    return () => {
      version.current += 1;
      clearTimeout(timer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft.id, sourceLocation, draft.useCurrentLocation, draft.openMap]);

  async function confirm() {
    if (
      submitting.current ||
      busy ||
      picking ||
      photoChoice === 'ask' ||
      (photoChoice === 'attach' && !photos.length)
    )
      return;
    if (!point || !isValidMapPoint(point)) {
      setNotice('Coloca y confirma el pin del incidente en el minimapa.');
      setMapOpen(true);
      return;
    }
    if (
      !userId ||
      !category ||
      title.trim().length < 5 ||
      description.trim().length < 20
    ) {
      setNotice(
        'Completa el título, la descripción, la categoría y la ubicación antes de enviar.'
      );
      setEditing(true);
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
          ...(address.trim()
            ? { location: cleanLocationReference(address) }
            : {}),
        },
        photos,
        online
      );
      if (result.status === 'sent')
        onFinish('Reporte enviado. Código: ' + result.reportId);
      else if (result.status === 'queued')
        onFinish(
          'Reporte guardado. Puedes reintentar el envío desde Crear reporte.'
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
  const selectedCategoryLabel = categories.find(
    ([key]) => key === category
  )?.[1];
  return (
    <View
      style={[
        styles.card,
        { borderColor: colors.border, backgroundColor: colors.surface },
      ]}
    >
      <Text style={[styles.caption, { color: colors.secondary }]}>
        Borrador de reporte
      </Text>
      <Text
        accessibilityRole="header"
        numberOfLines={3}
        style={[styles.title, { color: colors.text }]}
      >
        {title}
      </Text>
      <Text style={{ color: colors.secondary }}>
        Categoría · {selectedCategoryLabel}
      </Text>
      {hasAdditionalDetails(description, title) && (
        <Text numberOfLines={3} style={[styles.body, { color: colors.text }]}>
          {description}
        </Text>
      )}
      <View style={[styles.location, { borderColor: colors.border }]}>
        <Text style={{ color: colors.secondary, fontWeight: '600' }}>
          Ubicación
        </Text>
        <Text style={{ color: colors.text }}>
          {address || 'Sin referencia'}
        </Text>
        <Text
          accessibilityLiveRegion="polite"
          style={{ color: colors.secondary }}
        >
          {busy
            ? 'Buscando ubicación…'
            : selectedLabel
              ? selectedLabel
              : notice || 'Pin pendiente de confirmar'}
        </Text>
      </View>
      {!!notice && !editing && !!selectedLabel && (
        <Text
          accessibilityLiveRegion="polite"
          style={{ color: colors.secondary }}
        >
          {notice}
        </Text>
      )}
      <View style={styles.actions}>
        <Action
          label={point ? 'Ajustar pin en minimapa' : 'Colocar pin en minimapa'}
          onPress={() => setMapOpen(true)}
          primary={!point}
        />
        <Action label="Editar datos y mapa" onPress={() => setEditing(true)} />
      </View>
      <View style={[styles.location, { borderColor: colors.border }]}>
        <Text
          accessibilityRole="header"
          style={[styles.caption, { color: colors.text }]}
        >
          ¿Quieres adjuntar una foto?
        </Text>
        <Text style={{ color: colors.secondary }}>
          Es opcional. Puedes añadir imágenes antes de enviar.
        </Text>
        <View style={styles.actions}>
          <Action
            label="Sí, adjuntar foto"
            onPress={() => setPhotoChoice('attach')}
            primary={photoChoice === 'attach'}
            disabled={picking || sending}
          />
          <Action
            label="No, continuar sin foto"
            onPress={skipPhotos}
            primary={photoChoice === 'skip'}
            disabled={picking || sending}
          />
        </View>
      </View>
      {photoChoice === 'attach' && (
        <EvidenceAttachments
          photos={photos}
          busy={picking || sending}
          progress={null}
          onAttach={(source) => void attachPhoto(source)}
          onRemove={removeAttachment}
        />
      )}
      <View style={styles.actions}>
        <Action
          label={sending ? 'Enviando…' : 'Confirmar y enviar'}
          onPress={() => void confirm()}
          disabled={
            sending ||
            busy ||
            picking ||
            photoChoice === 'ask' ||
            (photoChoice === 'attach' && !photos.length)
          }
          primary
        />
        <Action
          label="Cancelar reporte"
          onPress={onCancel}
          disabled={sending}
        />
      </View>
      <Modal
        visible={editing || mapOpen}
        animationType="slide"
        onRequestClose={() => (mapOpen ? setMapOpen(false) : setEditing(false))}
      >
        <SafeAreaView
          style={[styles.modal, { backgroundColor: colors.background }]}
        >
          {mapOpen ? (
            <IncidentLocationMap
              value={point}
              reference={referencePoint}
              locate={locate}
              onClose={() => setMapOpen(false)}
              onConfirm={(next) => {
                setPoint(next);
                setSelectedLabel('Punto confirmado en el minimapa');
                setNotice('');
                setMapOpen(false);
              }}
            />
          ) : (
            <KeyboardAvoidingView
              style={styles.modal}
              behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
              <Text
                accessibilityRole="header"
                style={[styles.title, { color: colors.text }]}
              >
                Editar reporte
              </Text>
              <ScrollView
                style={styles.modal}
                contentContainerStyle={styles.form}
                keyboardShouldPersistTaps="handled"
              >
                <Text style={{ color: colors.secondary }}>
                  Título del problema
                </Text>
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
                <Text style={{ color: colors.secondary }}>
                  Referencia en La Paz
                </Text>
                <TextInput
                  accessibilityLabel="Referencia de ubicación"
                  value={address}
                  maxLength={200}
                  placeholder="Ej. Plaza San Francisco, La Paz"
                  placeholderTextColor={colors.muted}
                  onChangeText={(value) => {
                    version.current += 1;
                    clearTimeout(timer.current);
                    setAddress(value);
                    setPoint(undefined);
                    setReferencePoint(undefined);
                    setSelectedLabel('');
                    setPlaces([]);
                    setBusy(false);
                    setNotice('');
                    if (value.trim().length >= 3)
                      timer.current = setTimeout(
                        () => void lookup(value, false),
                        900
                      );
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
                    label="Abrir minimapa"
                    onPress={() => setMapOpen(true)}
                  />
                </View>
                {places.map((place) => (
                  <Action
                    key={place.latitude + ',' + place.longitude}
                    label={place.label}
                    onPress={() => {
                      setReferencePoint({
                        latitude: place.latitude,
                        longitude: place.longitude,
                      });
                      setPoint(undefined);
                      setSelectedLabel('');
                      setNotice(
                        'Referencia seleccionada. Confirma el punto en el minimapa.'
                      );
                      setMapOpen(true);
                    }}
                  />
                ))}
                {(busy || !!notice) && (
                  <Text
                    accessibilityLiveRegion="polite"
                    style={{ color: colors.secondary }}
                  >
                    {busy ? 'Buscando ubicación…' : notice}
                  </Text>
                )}
              </ScrollView>
              <Action label="Listo" onPress={() => setEditing(false)} primary />
            </KeyboardAvoidingView>
          )}
        </SafeAreaView>
      </Modal>
    </View>
  );
}

function Action({
  label,
  onPress,
  disabled = false,
  primary = false,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  primary?: boolean;
}) {
  const { colors } = useHaloTheme();
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.action,
        {
          borderColor: colors.controlBorder,
          backgroundColor: primary ? colors.brandSurface : 'transparent',
          opacity: disabled ? 0.5 : 1,
        },
      ]}
    >
      <Text
        style={{
          color: primary ? colors.onForest : colors.forestDeep,
          fontWeight: '600',
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
    gap: 7,
    marginBottom: 8,
    flexShrink: 1,
  },
  caption: { fontSize: 13, fontWeight: '600' },
  title: { fontSize: 20, fontWeight: '700' },
  body: { fontSize: 16, lineHeight: 23 },
  location: { borderTopWidth: 1, paddingTop: 8, gap: 3 },
  modal: { flex: 1, padding: 12, gap: 8 },
  form: { gap: 8, paddingBottom: 16 },
  field: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    minHeight: 44,
    fontSize: 16,
  },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  action: {
    minHeight: 44,
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
});
