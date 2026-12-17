import { useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../api/client';
import type { Evidence } from '../services/mediaService';
import {
  createOfflineSync,
  type ReportInput,
  type SyncProgress,
} from '../services/offlineSyncService';
import { useAuthStore } from '../store/useAuthStore';

export function useReportSubmission(userId: string) {
  const queue = useMemo(() => createOfflineSync(userId, api), [userId]);
  const active = useRef<AbortController | null>(null);
  const [pending, setPending] = useState(0);
  const [progress, setProgress] = useState<SyncProgress | null>(null);
  const [feedback, setFeedback] = useState('');
  const [reportId, setReportId] = useState<string>();
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let disposed = false;
    void queue
      .count()
      .then((count) => {
        if (!disposed) setPending(count);
      })
      .catch(() => {
        if (!disposed)
          setFeedback('No se pudieron consultar los reportes pendientes.');
      });
    return () => {
      disposed = true;
      active.current?.abort();
    };
  }, [queue]);

  async function run(
    report?: ReportInput,
    photos: Evidence[] = [],
    sendNow = true
  ) {
    if (active.current) throw new Error('Ya hay un envío en curso.');
    const { session, epoch } = useAuthStore.getState();
    if (session?.user.userId !== userId)
      throw new Error('Vuelve a iniciar sesión para enviar.');

    const controller = new AbortController();
    const { signal } = controller;
    active.current = controller;
    const unsubscribe = useAuthStore.subscribe((state) => {
      if (state.epoch !== epoch) controller.abort();
    });
    setSending(true);
    setFeedback('');
    setReportId(undefined);
    try {
      const draftId = report ? await queue.queue(report, photos) : undefined;
      if (signal.aborted) return { status: 'cancelled' as const };
      if (!sendNow) {
        setFeedback(
          'Reporte guardado. Reintenta el envío cuando tengas conexión.'
        );
        return { status: 'queued' as const };
      }
      let confirmedId: string | undefined;
      try {
        const sent = await queue.sync(
          signal,
          (value) => {
            if (!signal.aborted) setProgress(value);
          },
          (_count, id) => {
            if (!signal.aborted) {
              confirmedId = id;
              setReportId(id);
            }
          },
          draftId
        );
        if (!signal.aborted && sent === 0)
          setFeedback('No hay reportes pendientes.');
      } catch {
        if (!signal.aborted)
          setFeedback(
            'Quedaron reportes guardados. Reintenta el envío cuando tengas conexión.'
          );
      }
      return signal.aborted
        ? { status: 'cancelled' as const }
        : confirmedId
          ? { status: 'sent' as const, reportId: confirmedId }
          : { status: 'queued' as const };
    } finally {
      unsubscribe();
      active.current = null;
      if (!signal.aborted) {
        setProgress(null);
        setSending(false);
        void queue
          .count()
          .then(setPending)
          .catch(() => undefined);
      }
    }
  }

  return { pending, progress, feedback, reportId, sending, run };
}
