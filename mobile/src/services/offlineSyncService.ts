import AsyncStorage from '@react-native-async-storage/async-storage';
import type { AxiosInstance } from 'axios';
import { randomUUID } from 'expo-crypto';
import * as FileSystem from 'expo-file-system/legacy';
import type { ApiResponse } from '../api/client';
import type { Coordinates } from '../hooks/useUserLocation';
import { open, seal } from './draftEncryption';
import type { Evidence } from './mediaService';
import { uploadEvidence, type UploadedEvidence } from './s3Uploader';

export const categories = [
  ['incendio', 'Incendio'],
  ['inundacion', 'Inundación'],
  ['delito', 'Delito / robo'],
  ['accidente', 'Accidente'],
  ['bloqueo', 'Bloqueo vial'],
  ['infraestructura', 'Infraestructura urbana'],
  ['otros', 'Otros'],
] as const;

export type ReportInput = Coordinates & {
  title: string;
  description: string;
  category: (typeof categories)[number][0];
};

type SavedPhoto = { size: number; uploaded?: UploadedEvidence };
type Draft = {
  id: string;
  createdAt: number;
  report: ReportInput;
  photos: SavedPhoto[];
};
export type SyncProgress = { photo: number; total: number; progress: number };

export function createSyncScheduler(
  signal: AbortSignal,
  sync: () => Promise<boolean>
) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let running = false;
  let failures = 0;
  let requested = false;

  signal.addEventListener('abort', () => clearTimeout(timer), { once: true });

  async function attempt() {
    if (signal.aborted) return;
    if (running) {
      requested = true;
      return;
    }
    clearTimeout(timer);
    running = true;
    requested = false;
    const succeeded = await sync();
    running = false;
    if (signal.aborted) return;

    failures = succeeded ? 0 : Math.min(failures + 1, 6);
    if (succeeded && !requested) return;
    const delay = succeeded ? 0 : Math.min(1000 * 2 ** (failures - 1), 30_000);
    timer = setTimeout(trigger, delay);
  }

  function trigger() {
    void attempt();
  }

  return trigger;
}

export function createOfflineSync(userId: string, api: AxiosInstance) {
  const owner = encodeURIComponent(userId);
  const prefix = 'halo.report.' + owner + ':';
  const storageKey = (id: string) => prefix + id;
  const folder = (id: string) =>
    FileSystem.documentDirectory + 'halo-reports/' + owner + '/' + id + '/';
  let running: Promise<number> | undefined;
  let activeSignal: AbortSignal | undefined;

  const save = async (draft: Draft) => {
    const key = storageKey(draft.id);
    await AsyncStorage.setItem(key, await seal(key, JSON.stringify(draft)));
  };

  async function queue(report: ReportInput, evidence: Evidence[]) {
    const id = randomUUID();
    const draft: Draft = {
      id,
      createdAt: Date.now(),
      report,
      photos: evidence.map(({ size }) => ({ size })),
    };
    const path = folder(id);
    try {
      if (!FileSystem.documentDirectory && evidence.length) {
        throw new Error('No hay almacenamiento disponible para las fotos.');
      }
      if (evidence.length)
        await FileSystem.makeDirectoryAsync(path, { intermediates: true });
      for (const [index, item] of evidence.entries()) {
        const photoKey = storageKey(id) + ':' + index;
        const base64 = await FileSystem.readAsStringAsync(item.uri, {
          encoding: FileSystem.EncodingType.Base64,
        });
        await FileSystem.writeAsStringAsync(
          path + index + '.enc',
          await seal(photoKey, base64)
        );
      }
      await save(draft);
      return id;
    } catch (error) {
      await FileSystem.deleteAsync(path, { idempotent: true }).catch(
        () => undefined
      );
      throw error;
    }
  }

  const keys = async () =>
    (await AsyncStorage.getAllKeys()).filter((key) => key.startsWith(prefix));

  async function processQueue(
    signal: AbortSignal,
    progress: (value: SyncProgress) => void,
    sent: (count: number, reportId: string) => void,
    draftId?: string
  ) {
    const drafts = await Promise.all(
      (draftId ? [storageKey(draftId)] : await keys()).map(async (key) => {
        const value = await AsyncStorage.getItem(key);
        return value ? (JSON.parse(await open(key, value)) as Draft) : null;
      })
    );
    const ordered = drafts
      .filter((draft): draft is Draft => draft !== null)
      .sort((a, b) => a.createdAt - b.createdAt);
    let count = 0;
    for (const draft of ordered) {
      if (signal.aborted) break;
      const path = folder(draft.id);
      for (const [index, item] of draft.photos.entries()) {
        if (item.uploaded) continue;
        if (signal.aborted) return count;
        const photoKey = storageKey(draft.id) + ':' + index;
        if (!FileSystem.cacheDirectory)
          throw new Error('No hay almacenamiento temporal disponible.');
        const uri =
          FileSystem.cacheDirectory + 'halo-' + draft.id + '-' + index + '.jpg';
        try {
          const photo = await FileSystem.readAsStringAsync(
            path + index + '.enc'
          );
          await FileSystem.writeAsStringAsync(
            uri,
            await open(photoKey, photo),
            {
              encoding: FileSystem.EncodingType.Base64,
            }
          );
          item.uploaded = await uploadEvidence(
            api,
            { uri, size: item.size },
            'evidencia-' + (index + 1) + '.jpg',
            (value) =>
              progress({
                photo: index + 1,
                total: draft.photos.length,
                progress: value,
              }),
            signal
          );
          await save(draft);
        } finally {
          await FileSystem.deleteAsync(uri, { idempotent: true }).catch(
            () => undefined
          );
        }
      }
      if (signal.aborted) break;
      const uploaded = draft.photos.flatMap((photo) =>
        photo.uploaded ? [photo.uploaded] : []
      );
      const {
        data: { data: report },
      } = await api.post<ApiResponse<{ reportId: string }>>(
        '/reports',
        {
          ...draft.report,
          clientRequestId: draft.id,
          imageUrl: uploaded[0]?.publicUrl,
          imageKeys: uploaded.map((item) => item.key),
        },
        { signal }
      );
      if (!report.reportId)
        throw new Error('El servidor no confirmó el reporte.');
      await AsyncStorage.removeItem(storageKey(draft.id));
      await FileSystem.deleteAsync(path, { idempotent: true }).catch(
        () => undefined
      );
      sent(++count, report.reportId);
    }
    return count;
  }

  function sync(
    signal: AbortSignal,
    onProgress: (value: SyncProgress) => void,
    onSent: (count: number, reportId: string) => void,
    draftId?: string
  ): Promise<number> {
    if (running) {
      if (activeSignal === signal) return running;
      return running
        .catch(() => undefined)
        .then(() => sync(signal, onProgress, onSent, draftId));
    }
    if (signal.aborted) return Promise.resolve(0);
    activeSignal = signal;
    running = processQueue(signal, onProgress, onSent, draftId).finally(() => {
      running = undefined;
      activeSignal = undefined;
    });
    return running;
  }

  return { queue, count: async () => (await keys()).length, sync };
}
