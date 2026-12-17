import React, { useRef, useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useHaloStyles, type ThemeColors, type ThemeUI } from '../theme';

export function PhotoGallery({ photos }: { photos: string[] }) {
  const { styles } = useHaloStyles(makeStyles);

  const [selected, setSelected] = useState<number | null>(null);
  const [scale, setScale] = useState(1);
  const pinch = useRef<{ distance: number; scale: number } | null>(null);
  function show(index: number | null) {
    pinch.current = null;
    setScale(1);
    setSelected(index);
  }
  return (
    <View>
      <ScrollView horizontal contentContainerStyle={styles.thumbnails}>
        {photos.map((uri, index) => (
          <Pressable
            key={`${uri}-${index}`}
            accessibilityRole="button"
            accessibilityLabel={`Abrir evidencia ${index + 1}`}
            onPress={() => show(index)}
          >
            <Image
              source={{ uri }}
              style={styles.thumbnail}
              accessibilityLabel={`Evidencia ${index + 1}`}
            />
          </Pressable>
        ))}
      </ScrollView>
      <Modal
        visible={selected !== null}
        animationType="fade"
        onRequestClose={() => show(null)}
      >
        <View style={styles.viewer}>
          {selected !== null && (
            <View
              style={styles.imageArea}
              onTouchStart={(event) => {
                const [a, b] = event.nativeEvent.touches;
                if (a && b)
                  pinch.current = {
                    distance: Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY),
                    scale,
                  };
              }}
              onTouchMove={(event) => {
                const [a, b] = event.nativeEvent.touches;
                if (a && b && pinch.current?.distance) {
                  const distance = Math.hypot(
                    a.pageX - b.pageX,
                    a.pageY - b.pageY
                  );
                  setScale(
                    Math.max(
                      1,
                      Math.min(
                        4,
                        (pinch.current.scale * distance) /
                          pinch.current.distance
                      )
                    )
                  );
                }
              }}
              onTouchEnd={() => {
                pinch.current = null;
              }}
            >
              <Image
                source={{ uri: photos[selected] }}
                resizeMode="contain"
                style={[styles.fullImage, { transform: [{ scale }] }]}
              />
            </View>
          )}
          <View style={styles.controls}>
            <Pressable
              accessibilityRole="button"
              onPress={() => show(Math.max(0, (selected ?? 0) - 1))}
              disabled={selected === 0}
            >
              <Text style={styles.control}>Anterior</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() =>
                setScale((value) => (value >= 4 ? 1 : Math.min(4, value + 1)))
              }
            >
              <Text style={styles.control}>Zoom</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => show((selected ?? 0) + 1)}
              disabled={selected === photos.length - 1}
            >
              <Text style={styles.control}>Siguiente</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => show(null)}>
              <Text style={styles.control}>Cerrar</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function makeStyles(colors: ThemeColors, _ui: ThemeUI) {
  return StyleSheet.create({
    thumbnails: { gap: 10, paddingTop: 4 },
    thumbnail: { width: 140, height: 140, borderRadius: 10 },
    viewer: { flex: 1, backgroundColor: '#111111', justifyContent: 'center' },
    imageArea: { flex: 1, overflow: 'hidden', justifyContent: 'center' },
    fullImage: { width: '100%', height: '100%' },
    controls: {
      flexDirection: 'row',
      justifyContent: 'space-around',
      padding: 16,
      gap: 8,
    },
    control: { color: colors.surface, fontWeight: '700', paddingVertical: 10 },
  });
}
