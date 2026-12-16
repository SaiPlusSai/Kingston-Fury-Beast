import React, { useRef, useState } from 'react';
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
import {
  PHOTO_LIMIT,
  pickPhoto,
  removePhoto,
  type Evidence,
} from '../services/mediaService';
import {
  categories,
  type ReportInput,
  type SyncProgress,
} from '../services/offlineSyncService';

type Props = {
  online: boolean;
  pending: number;
  progress: SyncProgress | null;
  feedback: string;
  onSubmit: (report: ReportInput, photos: Evidence[]) => Promise<void>;
  onRetry: () => void;
};

export function CreateReportScreen({
  online,
  pending,
  progress,
  feedback,
  onSubmit,
  onRetry,
}: Props) {
  const gps = useUserLocation({ automatic: false });
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ReportInput['category']>();
  const [lat, setLat] = useState('');
  const [lon, setLon] = useState('');
  const [photos, setPhotos] = useState<Evidence[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const running = useRef(false);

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
      if (
        title.trim().length < 5 ||
        description.trim().length < 20 ||
        !category
      ) {
        throw new Error(
          'Elige una categoría y escribe un título de al menos 5 caracteres y una descripción de al menos 20.'
        );
      }
      const latitude = Number(lat.trim().replace(',', '.'));
      const longitude = Number(lon.trim().replace(',', '.'));
      if (
        !lat.trim() ||
        !lon.trim() ||
        !Number.isFinite(latitude) ||
        !Number.isFinite(longitude) ||
        Math.abs(latitude) > 90 ||
        Math.abs(longitude) > 180
      ) {
        throw new Error(
          'Indica la ubicación del incidente mediante GPS o coordenadas válidas.'
        );
      }
      await onSubmit(
        {
          title: title.trim(),
          description: description.trim(),
          category,
          latitude,
          longitude,
        },
        photos
      );
      setTitle('');
      setDescription('');
      setCategory(undefined);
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
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.content}
    >
      <Text style={styles.title}>Nuevo reporte</Text>
      <Text accessibilityLiveRegion="polite" style={styles.text}>
        {online
          ? 'Con conexión'
          : 'Sin conexión. Los reportes guardados se enviarán cuando vuelva la red.'}
      </Text>
      <TextInput
        accessibilityLabel="Título"
        placeholder="Título"
        placeholderTextColor="#a3b6cc"
        value={title}
        onChangeText={setTitle}
        style={styles.input}
        maxLength={100}
        editable={!busy}
      />
      <TextInput
        accessibilityLabel="Descripción"
        placeholder="Describe el incidente"
        placeholderTextColor="#a3b6cc"
        value={description}
        onChangeText={setDescription}
        style={styles.input}
        maxLength={1000}
        multiline
        editable={!busy}
      />
      <Text style={styles.section}>Categoría</Text>
      <View style={styles.row}>
        {categories.map(([value, label]) => (
          <Button
            key={value}
            title={label}
            color={category === value ? '#0369a1' : '#364960'}
            disabled={busy}
            onPress={() => setCategory(value)}
          />
        ))}
      </View>
      <Text style={styles.section}>Ubicación del incidente</Text>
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
          value={lat}
          onChangeText={setLat}
          style={[styles.input, styles.coordinate]}
          keyboardType="numbers-and-punctuation"
          editable={!busy}
        />
        <TextInput
          accessibilityLabel="Longitud"
          placeholder="Longitud"
          placeholderTextColor="#a3b6cc"
          value={lon}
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
        disabled={busy}
        onPress={() => {
          void submit();
        }}
      />
      {!!error && (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      )}
      <Text accessibilityLiveRegion="polite" style={styles.text}>
        {feedback || (pending ? pending + ' reporte(s) en espera' : '')}
      </Text>
      {!!pending && online && (
        <Button title="Reintentar sincronización" onPress={onRetry} />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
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
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  error: { color: '#fca5a5' },
});
