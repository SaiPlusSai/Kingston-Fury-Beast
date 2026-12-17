import { useCallback, useEffect, useState } from 'react';
import {
  countActiveReports,
  countNearbyToday,
  countUnreadAlerts,
  getNearbyReports,
  type Coordinates,
  type NearbyIncident,
} from '../api/dashboard';

export type DashboardResult<T> =
  { state: 'loading' | 'error' } | { state: 'ready'; data: T };

export function useDashboard(center: Coordinates, locationReady: boolean) {
  const [attempt, setAttempt] = useState(0);
  const active = useDashboardRequest(countActiveReports, attempt);
  const alerts = useDashboardRequest(countUnreadAlerts, attempt);
  const [nearby, setNearby] = useState<
    DashboardResult<{
      incidents: NearbyIncident[];
      total: number;
    }>
  >({ state: 'loading' });
  const [today, setToday] = useState<DashboardResult<number>>({
    state: 'loading',
  });
  const { latitude, longitude } = center;

  useEffect(() => {
    if (!locationReady) return;
    const controller = new AbortController();
    const { signal } = controller;
    const coordinates = { latitude, longitude };

    async function load() {
      setNearby((previous) =>
        previous.state === 'ready' ? previous : { state: 'loading' }
      );
      setToday((previous) =>
        previous.state === 'ready' ? previous : { state: 'loading' }
      );
      try {
        const first = await getNearbyReports(coordinates, signal);
        if (signal.aborted) return;
        setNearby({
          state: 'ready',
          data: { incidents: first.data, total: first.pagination.total },
        });
        try {
          const count = await countNearbyToday(coordinates, first, signal);
          if (!signal.aborted) setToday({ state: 'ready', data: count });
        } catch {
          if (!signal.aborted)
            setToday((previous) =>
              previous.state === 'ready' ? previous : { state: 'error' }
            );
        }
      } catch {
        if (!signal.aborted) {
          setNearby((previous) =>
            previous.state === 'ready' ? previous : { state: 'error' }
          );
          setToday((previous) =>
            previous.state === 'ready' ? previous : { state: 'error' }
          );
        }
      }
    }

    void load();
    return () => controller.abort();
  }, [latitude, longitude, attempt, locationReady]);

  return {
    nearby,
    today,
    active,
    alerts,
    reload: useCallback(() => setAttempt((value) => value + 1), []),
  };
}

function useDashboardRequest(
  request: (signal: AbortSignal) => Promise<number>,
  attempt: number
) {
  const [completed, setCompleted] = useState<{
    attempt: number;
    result: DashboardResult<number>;
  }>();
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    request(signal).then(
      (data) => {
        if (!signal.aborted)
          setCompleted({ attempt, result: { state: 'ready', data } });
      },
      () => {
        if (!signal.aborted)
          setCompleted((previous) =>
            previous?.result.state === 'ready'
              ? { ...previous, attempt }
              : { attempt, result: { state: 'error' } }
          );
      }
    );
    return () => controller.abort();
  }, [request, attempt]);
  return completed?.result.state === 'ready' || completed?.attempt === attempt
    ? completed.result
    : { state: 'loading' as const };
}
