import * as FileSystem from 'expo-file-system/legacy';
import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

export const PHOTO_LIMIT = 3;
const MAX_BYTES = 1_000_000;

export type Evidence = { uri: string; size: number };

export function removePhoto(uri: string) {
  return FileSystem.deleteAsync(uri, { idempotent: true }).catch(
    () => undefined
  );
}

export async function pickPhoto(
  source: 'camera' | 'library'
): Promise<Evidence | null> {
  if (source === 'camera') {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted)
      throw new Error('Habilita el permiso de cámara para tomar una foto.');
  }
  const options = {
    mediaTypes: ImagePicker.MediaTypeOptions.Images,
    quality: 1,
  };
  const result =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);
  if (result.canceled) return null;
  const photo = result.assets[0];
  const attempts = [
    { maxEdge: 1920, compress: 0.7 },
    { maxEdge: 1280, compress: 0.6 },
    { maxEdge: 800, compress: 0.5 },
    { maxEdge: 480, compress: 0.4 },
  ];
  for (const { maxEdge, compress } of attempts) {
    const isWide = photo.width >= photo.height;
    const edge = Math.min(maxEdge, Math.max(photo.width, photo.height));
    const image = await ImageManipulator.manipulateAsync(
      photo.uri,
      [{ resize: isWide ? { width: edge } : { height: edge } }],
      { compress, format: ImageManipulator.SaveFormat.JPEG }
    );
    const info = await FileSystem.getInfoAsync(image.uri);
    if (info.exists && info.size > 0 && info.size < MAX_BYTES) {
      return { uri: image.uri, size: info.size };
    }
    await removePhoto(image.uri);
  }
  throw new Error('No se pudo comprimir la imagen a menos de 1 MB.');
}
