import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useSectionGuide } from '../guidance/GuideProvider';
import { useGlassInset } from '../navigation/GlassInsetContext';
import { useHaloStyles, type ThemeColors, type ThemeUI } from '../theme';

import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { TextReportDraft } from '../chat/reportDraft';
import { resolveDraftLocation } from '../chat/resolveDraftLocation';
import { useUserLocation } from '../hooks/useUserLocation';
import { EvidenceAttachments } from '../components/EvidenceAttachments';
import { HaloButton } from '../components/HaloButton';
import { CategorySelector } from '../components/CategorySelector';
import { LocationPicker } from '../components/LocationPicker';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import { useReportSubmission } from '../hooks/useReportSubmission';
import { useAuthStore } from '../store/useAuthStore';
import type { MainTabParamList } from '../types/navigation';
import {
  PHOTO_LIMIT,
  pickPhoto,
  removePhoto,
  type Evidence,
} from '../services/mediaService';
import type { ReportInput } from '../services/offlineSyncService';

type ScreenProps = BottomTabScreenProps<MainTabParamList, 'CreateReport'>;

export function CreateReportScreen({ route }: ScreenProps) {
  const userId = useAuthStore((state) => state.session?.user.userId);
  return userId ? (
    <ReportForm
      key={userId}
      userId={userId}
      coordinates={route.params?.coordinates}
      draft={route.params?.draft}
    />
  ) : null;
}

function ReportForm({
  userId,
  coordinates,
  draft,
}: {
  userId: string;
  coordinates?: Pick<ReportInput, 'latitude' | 'longitude'>;
  draft?: TextReportDraft;
}) {
  const { styles, colors, ui } = useHaloStyles(makeStyles);
  const glassInset = useGlassInset();
  useSectionGuide('create');
  const [coordinatesOpen, setCoordinatesOpen] = useState(false);

  const online = useNetworkStatus();
  const { pending, progress, feedback, reportId, sending, run } =
    useReportSubmission(userId);
  const gps = useUserLocation({ automatic: false });
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ReportInput['category']>();
  const [locationText, setLocationText] = useState('');
  const [locationNotice, setLocationNotice] = useState('');
  const [searching, setSearching] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const locationVersion = useRef(0);
  const lastDraft = useRef<string | undefined>(undefined);
  const dirty = useRef(false);
  const [lat, setLat] = useState<string>();
  const [lon, setLon] = useState<string>();
  const [previousCoordinates, setPreviousCoordinates] = useState(coordinates);
  const [photos, setPhotos] = useState<Evidence[]>([]);
  const photosRef = useRef(photos);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [attempted, setAttempted] = useState(false);
  const running = useRef(false);
  useEffect(() => {
    photosRef.current = photos;
    dirty.current = !!(
      title ||
      description ||
      category ||
      lat ||
      lon ||
      locationText ||
      photos.length ||
      coordinates
    );
  }, [
    title,
    description,
    category,
    lat,
    lon,
    locationText,
    photos,
    coordinates,
  ]);
  const searchLocation = useCallback(async (address: string) => {
    const version = ++locationVersion.current;
    setSearching(true);
    setLat('');
    setLon('');
    setLocationNotice('');
    const point = await resolveDraftLocation(address);
    if (version !== locationVersion.current) return;
    setSearching(false);
    if (point) {
      setLat(String(point.latitude));
      setLon(String(point.longitude));
      setLocationNotice(
        'Ubicación aproximada. Revisa el pin y ajústalo si hace falta.'
      );
    } else {
      setLocationNotice(
        'No se encontró la dirección. Coloca el pin en el mapa o usa tu ubicación.'
      );
    }
  }, []);
  const locate = gps.locate;
  const applyDraft = useCallback(
    (next: TextReportDraft) => {
      const version = ++locationVersion.current;
      setTitle(next.title);
      setReviewing(true);
      setDescription(next.description);
      setCategory(next.category);
      void Promise.all(
        photosRef.current.map((photo) => removePhoto(photo.uri))
      );
      setPhotos([]);
      setLocationText(next.location);
      setLat('');
      setLon('');
      setSearching(false);
      setLocationNotice('');
      setAttempted(false);
      setError('');
      if (next.useCurrentLocation) {
        setSearching(true);
        void locate().then((point) => {
          if (version !== locationVersion.current) return;
          setSearching(false);
          if (point) {
            setLat(String(point.latitude));
            setLon(String(point.longitude));
            setLocationNotice(
              'Ubicación actual seleccionada. Confirma el pin.'
            );
          } else
            setLocationNotice(
              'No se pudo obtener tu ubicación. Selecciona un punto en el mapa.'
            );
        });
      } else if (next.location) void searchLocation(next.location);
    },
    [locate, searchLocation]
  );
  useEffect(() => {
    if (!draft || lastDraft.current === draft.id) return;
    lastDraft.current = draft.id;
    if (dirty.current) {
      Alert.alert(
        'Reemplazar borrador',
        'Ya tienes un reporte sin enviar. ¿Quieres reemplazar sus datos?',
        [
          { text: 'Conservar', style: 'cancel' },
          {
            text: 'Reemplazar',
            style: 'destructive',
            onPress: () => applyDraft(draft),
          },
        ]
      );
    } else applyDraft(draft);
  }, [draft, applyDraft]);
  useEffect(
    () => () => {
      locationVersion.current += 1;
      lastDraft.current = undefined;
    },
    []
  );
  if (previousCoordinates !== coordinates) {
    setPreviousCoordinates(coordinates);
    setLat(undefined);
    setLon(undefined);
  }
  const latitudeText = lat ?? coordinates?.latitude.toString() ?? '';
  const longitudeText = lon ?? coordinates?.longitude.toString() ?? '';
  const latitude = Number(latitudeText.trim().replace(',', '.'));
  const longitude = Number(longitudeText.trim().replace(',', '.'));
  const validCoordinates =
    !!(latitudeText.trim() && longitudeText.trim()) &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    Math.abs(latitude) <= 90 &&
    Math.abs(longitude) <= 180;
  const descriptionError = attempted && description.trim().length < 20;
  const categoryError = attempted && !category;

  async function perform(work: () => Promise<void>) {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setError('');
    try {
      await work();
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : 'No se pudo completar la acción.'
      );
    } finally {
      running.current = false;
      setBusy(false);
    }
  }

  const submit = () =>
    perform(async () => {
      setAttempted(true);
      if (
        title.trim().length < 5 ||
        description.trim().length < 20 ||
        !category
      ) {
        throw new Error(
          'Elige una categoría y escribe un título de al menos 5 caracteres y una descripción de al menos 20.'
        );
      }
      if (!validCoordinates) {
        throw new Error(
          'Indica la ubicación del incidente mediante GPS o coordenadas válidas.'
        );
      }
      await run(
        {
          title: title.trim(),
          description: description.trim(),
          category,
          latitude,
          longitude,
          ...(locationText.trim() ? { location: locationText.trim() } : {}),
        },
        photos,
        online
      );
      setTitle('');
      setReviewing(false);
      setDescription('');
      setCategory(undefined);
      setLat('');
      setLon('');
      setLocationText('');
      setLocationNotice('');
      setAttempted(false);
      setPhotos([]);
      void Promise.all(photos.map((photo) => removePhoto(photo.uri)));
    });

  const attach = (source: 'camera' | 'library') =>
    perform(async () => {
      if (photos.length >= PHOTO_LIMIT) return;
      const photo = await pickPhoto(source);
      if (photo) setPhotos((current) => [...current, photo]);
    });

  return (
    <ScrollView
      style={styles.screen}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[
        styles.content,
        glassInset > 0 && { paddingBottom: glassInset + 12 },
      ]}
    >
      <Text accessibilityRole="header" style={ui.title}>
        Crear reporte
      </Text>
      <Text style={styles.text}>
        Describe el incidente y señala dónde ocurrió.
      </Text>
      {!online && (
        <Text accessibilityLiveRegion="polite" style={styles.offline}>
          Sin conexión. Puedes guardar el reporte para enviarlo después.
        </Text>
      )}
      <View style={styles.formCard}>
        <Text accessibilityRole="header" style={ui.section}>
          1. Detalles
        </Text>
        <Text style={styles.section}>Título</Text>
        <TextInput
          accessibilityLabel="Título"
          placeholder="Ej. Semáforo fuera de servicio"
          placeholderTextColor={colors.muted}
          value={title}
          onChangeText={setTitle}
          style={[
            styles.input,
            attempted && title.trim().length < 5 && styles.invalid,
          ]}
          maxLength={100}
          editable={!busy}
        />
        <Text style={styles.section}>Descripción</Text>
        <TextInput
          accessibilityLabel="Descripción"
          placeholder="Describe el incidente"
          placeholderTextColor={colors.muted}
          value={description}
          onChangeText={setDescription}
          style={[
            styles.input,
            styles.multiline,
            descriptionError && styles.invalid,
          ]}
          maxLength={1000}
          multiline
          editable={!busy}
        />
        {descriptionError && (
          <Text accessibilityRole="alert" style={styles.error}>
            Escribe al menos 20 caracteres.
          </Text>
        )}
        <CategorySelector
          value={category}
          disabled={busy}
          onChange={setCategory}
          error={categoryError ? 'Selecciona una categoría.' : undefined}
        />
      </View>
      <View style={styles.formCard}>
        <Text accessibilityRole="header" style={ui.section}>
          2. Ubicación
        </Text>
        {reviewing && (
          <Text style={styles.text}>
            Revisa los datos sugeridos antes de confirmar el reporte.
          </Text>
        )}
        <Text style={styles.section}>Dirección o referencia</Text>
        <TextInput
          accessibilityLabel="Dirección o referencia"
          placeholder="Calle, avenida o punto de referencia"
          placeholderTextColor={colors.muted}
          value={locationText}
          maxLength={300}
          editable={!busy}
          style={styles.input}
          onChangeText={(value) => {
            locationVersion.current += 1;
            setSearching(false);
            setLocationText(value);
            setLocationNotice('');
            setLat('');
            setLon('');
          }}
        />
        {!!locationText.trim() && (
          <HaloButton
            title={
              searching ? 'Buscando ubicación…' : 'Buscar dirección en el mapa'
            }
            secondary
            disabled={searching || busy}
            onPress={() => {
              void searchLocation(locationText);
            }}
          />
        )}
        {!!locationNotice && (
          <Text accessibilityLiveRegion="polite" style={styles.text}>
            {locationNotice}
          </Text>
        )}
        <LocationPicker
          disabled={busy}
          value={validCoordinates ? { latitude, longitude } : undefined}
          onChange={(position) => {
            locationVersion.current += 1;
            setSearching(false);
            setLat(String(position.latitude));
            setLon(String(position.longitude));
          }}
        />
        <HaloButton
          title={gps.loading ? 'Buscando ubicación…' : 'Usar mi ubicación'}

          secondary
          disabled={gps.loading || busy}
          onPress={() => {
            void perform(async () => {
              locationVersion.current += 1;
              setSearching(false);
              const position = await gps.locate();
              if (!position) return;
              setLocationText('');
              setLocationNotice(
                'Ubicación actual seleccionada. Confirma el pin.'
              );
              setLat(String(position.latitude));
              setLon(String(position.longitude));
            });
          }}
        />
        {!!gps.error && (
          <Text accessibilityLiveRegion="polite" style={styles.text}>
            {gps.error}
          </Text>
        )}
        <Text
          accessibilityRole="button"
          style={styles.text}
          onPress={() => setCoordinatesOpen(!coordinatesOpen)}
        >
          {coordinatesOpen
            ? 'Ocultar coordenadas'
            : 'Introducir coordenadas manualmente'}
        </Text>
        {coordinatesOpen && (
          <View style={styles.row}>
            <TextInput
              accessibilityLabel="Latitud"
              placeholder="Latitud"
              placeholderTextColor={colors.muted}
              value={latitudeText}
              onChangeText={setLat}
              style={[styles.input, styles.coordinate]}
              keyboardType="numbers-and-punctuation"
              editable={!busy}
            />
            <TextInput
              accessibilityLabel="Longitud"
              placeholder="Longitud"
              placeholderTextColor={colors.muted}
              value={longitudeText}
              onChangeText={setLon}
              style={[styles.input, styles.coordinate]}
              keyboardType="numbers-and-punctuation"
              editable={!busy}
            />
          </View>
        )}
      </View>
      <View style={styles.formCard}>
        <Text accessibilityRole="header" style={ui.section}>
          3. Evidencia opcional
        </Text>
        <EvidenceAttachments
          photos={photos}
          busy={busy}
          progress={progress}
          onAttach={(source) => {
            void attach(source);
          }}
          onRemove={(photo) => {
            setPhotos((current) =>
              current.filter((item) => item.uri !== photo.uri)
            );
            void removePhoto(photo.uri);
          }}
        />
      </View>
      <HaloButton
        busy={busy || sending}
        title={
          busy
            ? 'Procesando…'
            : online
              ? reviewing
                ? 'Confirmar y enviar'
                : 'Enviar reporte'
              : 'Guardar para enviar'
        }
        disabled={busy || sending}
        onPress={() => {
          void submit();
        }}
      />
      {!!error && (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      )}
      {reportId && (
        <Text
          accessibilityRole="header"
          accessibilityLiveRegion="polite"
          style={styles.section}
        >
          Reporte enviado. ID: {reportId}
        </Text>
      )}
      <Text accessibilityLiveRegion="polite" style={styles.text}>
        {feedback || (pending ? pending + ' reporte(s) en espera' : '')}
      </Text>
      {!!pending && online && (
        <HaloButton
          title="Reintentar envío"
          secondary
          disabled={busy || sending}
          onPress={() => {
            void perform(async () => {
              await run();
            });
          }}
        />
      )}
    </ScrollView>
  );
}

function makeStyles(colors: ThemeColors, ui: ThemeUI) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    content: {
      gap: 14,
      padding: 16,
      paddingBottom: 28,
      width: '100%',
      maxWidth: 660,
      alignSelf: 'center',
    },
    text: ui.body,
    connection: {
      color: colors.forestDeep,
      backgroundColor: colors.greenTint,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 9,
      alignSelf: 'flex-start',
      fontWeight: '700',
      fontSize: 13,
    },
    offline: { color: colors.amber, backgroundColor: colors.amberTint },
    formCard: {
      gap: 12,
      paddingVertical: 14,
      borderTopWidth: 1,
      borderColor: colors.border,
    },
    heading: { flexDirection: 'row', alignItems: 'center', gap: 7 },
    section: { color: colors.text, fontWeight: '700', fontSize: 14 },
    input: ui.input,
    multiline: { minHeight: 98, textAlignVertical: 'top' },
    coordinate: { flex: 1 },
    invalid: { borderColor: colors.danger, borderWidth: 1 },
    row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    error: { color: colors.danger },
  });
}
