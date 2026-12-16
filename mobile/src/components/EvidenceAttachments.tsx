import React from 'react';
import {
  Button,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { PHOTO_LIMIT, type Evidence } from '../services/mediaService';
import type { SyncProgress } from '../services/offlineSyncService';

type Props = {
  photos: Evidence[];
  busy: boolean;
  progress: SyncProgress | null;
  onAttach: (source: 'camera' | 'library') => void;
  onRemove: (photo: Evidence) => void;
};

export function EvidenceAttachments({
  photos,
  busy,
  progress,
  onAttach,
  onRemove,
}: Props) {
  const full = photos.length >= PHOTO_LIMIT;
  const percentage = Math.max(
    0,
    Math.min(100, Math.round((progress?.progress ?? 0) * 100))
  );
  return (
    <View style={styles.section}>
      <Text style={styles.title}>
        Evidencia ({photos.length}/{PHOTO_LIMIT})
      </Text>
      <Text style={styles.hint}>
        Fotos opcionales. Puedes usar la cámara o la galería.
      </Text>
      <View style={styles.buttons}>
        <Button
          title="Tomar foto"
          disabled={busy || full}
          onPress={() => onAttach('camera')}
        />
        <Button
          title="Elegir de galería"
          disabled={busy || full}
          onPress={() => onAttach('library')}
        />
      </View>
      {!!photos.length && (
        <ScrollView
          horizontal
          contentContainerStyle={styles.buttons}
          keyboardShouldPersistTaps="handled"
        >
          {photos.map((photo, index) => (
            <View key={photo.uri}>
              <Image
                accessibilityLabel={'Evidencia ' + (index + 1)}
                source={{ uri: photo.uri }}
                style={styles.photo}
              />
              <Button
                title="Quitar"
                accessibilityLabel={'Quitar evidencia ' + (index + 1)}
                disabled={busy}
                onPress={() => onRemove(photo)}
              />
            </View>
          ))}
        </ScrollView>
      )}
      {progress && (
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: 100, now: percentage }}
        >
          <Text style={styles.title}>
            Subiendo foto {progress.photo} de {progress.total} · {percentage}%
          </Text>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${percentage}%` }]} />
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 8 },
  title: { color: '#e5f0ff', fontWeight: '700' },
  hint: { color: '#b4c9de' },
  buttons: { flexDirection: 'row', gap: 8 },
  photo: { width: 80, height: 80, borderRadius: 8 },
  progressTrack: {
    height: 6,
    backgroundColor: '#364960',
    borderRadius: 3,
    marginTop: 4,
  },
  progressFill: { height: 6, backgroundColor: '#38bdf8', borderRadius: 3 },
});
