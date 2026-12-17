import { useEffect, useRef } from 'react';
import { useScreenActive } from './useScreenActive';
import { useReportUpdates } from '../store/useReportUpdates';

export function useForegroundRefresh(refresh: () => void, intervalMs: number) {
  const active = useScreenActive();
  const revision = useReportUpdates((state) => state.revision);
  const previousRevision = useRef(revision);
  const callback = useRef(refresh);
  const wasActive = useRef(active);
  useEffect(() => {
    callback.current = refresh;
  }, [refresh]);
  useEffect(() => {
    if (revision !== previousRevision.current) {
      previousRevision.current = revision;
      if (active) callback.current();
    }
  }, [revision, active]);
  useEffect(() => {
    if (active && !wasActive.current) callback.current();
    wasActive.current = active;
    if (!active) return;
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      timer = setTimeout(() => {
        callback.current();
        schedule();
      }, intervalMs);
    };
    schedule();
    return () => clearTimeout(timer);
  }, [active, intervalMs]);
}
