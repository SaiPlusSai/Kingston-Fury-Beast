import React, { useRef, useState } from 'react';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import {
  Button,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useUserLocation } from '../hooks/useUserLocation';
import { EvidenceAttachments } from '../components/EvidenceAttachments';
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
    />
  ) : null;
}

function ReportForm({
  userId,
  coordinates,
}: {
  userId: string;
  coordinates?: Pick<ReportInput, 'latitude' | 'longitude'>;
}) {
  const online = useNetworkStatus();
  const { pending, progress, feedback, reportId, sending, run } =
    useReportSubmission(userId);
  const gps = useUserLocation({ automatic: false });
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ReportInput['category']>();
  const [lat, setLat] = useState<string>();
  const [lon, setLon] = useState<string>();
  const [previousCoordinates, setPreviousCoordinates] = useState(coordinates);
  const [photos, setPhotos] = useState<Evidence[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [attempted, setAttempted] = useState(false);
  const running = useRef(false);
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
        },
        photos,
        online
      );
      setTitle('');
      setDescription('');
      setCategory(undefined);
      setLat('');
      setLon('');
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
      contentContainerStyle={styles.content}
    >
      <Text style={styles.title}>Nuevo reporte</Text>
      <Text accessibilityLiveRegion="polite" style={styles.text}>
        {online
          ? 'Con conexión'
          : 'Sin conexión. Puedes guardar el reporte y reintentar el envío cuando vuelva la red.'}
      </Text>
      <TextInput
        accessibilityLabel="Título"
        placeholder="Título"
        placeholderTextColor="#a3b6cc"
        value={title}
        onChangeText={setTitle}
        style={[
          styles.input,
          attempted && title.trim().length < 5 && styles.invalid,
        ]}
        maxLength={100}
        editable={!busy}
      />
      <TextInput
        accessibilityLabel="Descripción"
        placeholder="Describe el incidente"
        placeholderTextColor="#a3b6cc"
        value={description}
        onChangeText={setDescription}
        style={[styles.input, descriptionError && styles.invalid]}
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
      <Text style={styles.section}>Ubicación del incidente</Text>
      <LocationPicker
        disabled={busy}
        value={validCoordinates ? { latitude, longitude } : undefined}
        onChange={(position) => {
          setLat(String(position.latitude));
          setLon(String(position.longitude));
        }}
      />
      <Button
        title={gps.loading ? 'Buscando ubicación…' : 'Usar mi ubicación'}
        disabled={gps.loading || busy}
        onPress={() => {
          void perform(async () => {
            const position = await gps.locate();
            if (!position) return;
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
      <View style={styles.row}>
        <TextInput
          accessibilityLabel="Latitud"
          placeholder="Latitud"
          placeholderTextColor="#a3b6cc"
          value={latitudeText}
          onChangeText={setLat}
          style={[styles.input, styles.coordinate]}
          keyboardType="numbers-and-punctuation"
          editable={!busy}
        />
        <TextInput
          accessibilityLabel="Longitud"
          placeholder="Longitud"
          placeholderTextColor="#a3b6cc"
          value={longitudeText}
          onChangeText={setLon}
          style={[styles.input, styles.coordinate]}
          keyboardType="numbers-and-punctuation"
          editable={!busy}
        />
      </View>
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
      <Button
        title={
          busy
            ? 'Procesando…'
            : online
              ? 'Enviar reporte'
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
        <Button
          title="Reintentar envío"
          disabled={busy || sending}
          onPress={() => {
            void perform(() => run());
          }}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0f172a' },
  content: { gap: 12, padding: 16 },
  title: { color: '#f0f6ff', fontSize: 24, fontWeight: '700' },
  text: { color: '#b4c9de' },
  section: { color: '#e5f0ff', fontWeight: '700' },
  input: {
    color: '#f0f6ff',
    backgroundColor: '#203149',
    minHeight: 44,
    borderRadius: 8,
    padding: 10,
  },
  coordinate: { flex: 1 },
  invalid: { borderColor: '#fca5a5', borderWidth: 1 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  error: { color: '#fca5a5' },
});
