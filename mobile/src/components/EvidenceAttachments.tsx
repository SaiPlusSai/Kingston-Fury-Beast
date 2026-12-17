import React from 'react';
import { useHaloStyles, type ThemeColors, type ThemeUI } from '../theme';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { HaloButton } from './HaloButton';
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
  const { styles, colors, ui } = useHaloStyles(makeStyles);

  const full = photos.length >= PHOTO_LIMIT;
  const percentage = Math.max(
    0,
    Math.min(100, Math.round((progress?.progress ?? 0) * 100))
  );
  return (
    <View style={styles.section}>
      <View style={styles.heading}>
        <Ionicons name="camera-outline" color={colors.primary} size={20} />
        <Text accessibilityRole="header" style={ui.section}>
          Evidencia ({photos.length}/{PHOTO_LIMIT})
        </Text>
      </View>
      <Text style={styles.hint}>
        Fotos opcionales. Puedes usar la cámara o la galería.
      </Text>
      <View style={styles.buttons}>
        <HaloButton
          title="Tomar foto"
          secondary
          disabled={busy || full}
          onPress={() => onAttach('camera')}
        />
        <HaloButton
          title="Elegir de galería"
          secondary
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
              <HaloButton
                title="Quitar"
                secondary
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

function makeStyles(colors: ThemeColors, _ui: ThemeUI) {
  return StyleSheet.create({
    section: { gap: 8 },
    title: { color: colors.text, fontWeight: '700' },
    hint: { color: colors.secondary },
    heading: { flexDirection: 'row', alignItems: 'center', gap: 7 },
    buttons: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
    photo: { width: 80, height: 80, borderRadius: 8 },
    progressTrack: {
      height: 6,
      backgroundColor: colors.inset,
      borderRadius: 3,
      marginTop: 4,
    },
    progressFill: {
      height: 6,
      backgroundColor: colors.primary,
      borderRadius: 3,
    },
  });
}
