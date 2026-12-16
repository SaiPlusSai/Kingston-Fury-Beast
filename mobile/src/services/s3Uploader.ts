import type { AxiosInstance } from 'axios';
import * as FileSystem from 'expo-file-system/legacy';
import type { ApiResponse } from '../api/client';
import type { Evidence } from './mediaService';

export type UploadedEvidence = { key: string; publicUrl: string };
type Presigned = UploadedEvidence & { uploadUrl: string };

export async function uploadEvidence(
  api: AxiosInstance,
  evidence: Evidence,
  name: string,
  onProgress: (progress: number) => void,
  signal: AbortSignal
): Promise<UploadedEvidence> {
  const {
    data: { data },
  } = await api.post<ApiResponse<Presigned>>(
    '/uploads/presigned-url',
    {
      fileName: name,
      contentType: 'image/jpeg',
      fileSize: evidence.size,
      purpose: 'report',
    },
    { signal }
  );
  if (!/^https:\/\//i.test(data.uploadUrl)) {
    throw new Error('El servidor no devolvió una URL de subida segura.');
  }
  if (signal.aborted) throw new Error('Subida cancelada.');
  const task = FileSystem.createUploadTask(
    data.uploadUrl,
    evidence.uri,
    {
      httpMethod: 'PUT',
      uploadType: FileSystem.FileSystemUploadType.BINARY_CONTENT,
      headers: { 'Content-Type': 'image/jpeg' },
    },
    ({ totalBytesSent, totalBytesExpectedToSend }) => {
      if (totalBytesExpectedToSend > 0)
        onProgress(totalBytesSent / totalBytesExpectedToSend);
    }
  );
  const cancel = () => {
    void task.cancelAsync().catch(() => undefined);
  };
  signal.addEventListener('abort', cancel, { once: true });
  try {
    const result = await task.uploadAsync();
    if (!result || result.status < 200 || result.status >= 300) {
      throw new Error(
        'No se pudo subir la evidencia. Se conservará para reintentar.'
      );
    }
    onProgress(1);
    return { key: data.key, publicUrl: data.publicUrl };
  } finally {
    signal.removeEventListener('abort', cancel);
  }
}
