import { useCallback, useEffect, useState } from 'react';
import {
  countActiveReports,
  countCityToday,
  countUnreadAlerts,
  getCityIncidents,
  mapLoadError,
  type Coordinates,
  type NearbyIncident,
  type ReportVoteResult,
} from '../api/dashboard';

export type DashboardResult<T> =
  | { state: 'loading' | 'error'; message?: string }
  | { state: 'ready'; data: T; stale?: boolean };

export function useDashboard(center: Coordinates) {
  const [attempt, setAttempt] = useState(0);
  const [cityAttempt, setCityAttempt] = useState(0);
  const active = useDashboardRequest(countActiveReports, attempt);
  const alerts = useDashboardRequest(countUnreadAlerts, attempt);
  const [nearby, setNearby] = useState<
    DashboardResult<{
      incidents: NearbyIncident[];
    }>
  >({ state: 'loading' });
  const { latitude, longitude } = center;

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const coordinates = { latitude, longitude };

    async function load() {
      setNearby((previous) =>
        previous.state === 'ready' ? previous : { state: 'loading' }
      );
      try {
        const incidents = await getCityIncidents(coordinates, signal);
        if (signal.aborted) return;
        setNearby((previous) => {
          const known = new Map(
            previous.state === 'ready'
              ? previous.data.incidents.map(
                  (item) => [item.reportId, item.voteState] as const
                )
              : []
          );
          return {
            state: 'ready',
            data: {
              incidents: incidents.map((item) => ({
                ...item,
                voteState: item.voteState ?? known.get(item.reportId),
              })),
            },
          };
        });
      } catch (error: unknown) {
        if (!signal.aborted) {
          setNearby((previous) =>
            previous.state === 'ready'
              ? { ...previous, stale: true }
              : { state: 'error', message: mapLoadError(error) }
          );
        }
      }
    }

    void load();
    return () => controller.abort();
  }, [latitude, longitude, cityAttempt]);

  const today: DashboardResult<number> =
    nearby.state === 'ready'
      ? {
          state: 'ready',
          data: countCityToday(nearby.data.incidents),
          stale: nearby.stale,
        }
      : { state: nearby.state };

  return {
    nearby,
    today,
    active,
    alerts,
    applyVote: useCallback(
      (
        id: string,
        voteType: 'upvote' | 'downvote',
        result: ReportVoteResult
      ) => {
        setNearby((previous) => {
          if (previous.state !== 'ready') return previous;
          return {
            ...previous,
            data: {
              incidents: previous.data.incidents.map((item) =>
                item.reportId !== id
                  ? item
                  : {
                      ...item,
                      status: result.status ?? item.status,
                      upvotesCount: Array.isArray(result.upvotes)
                        ? result.upvotes.length
                        : item.upvotesCount,
                      downvotesCount: Array.isArray(result.downvotes)
                        ? result.downvotes.length
                        : item.downvotesCount,
                      voteState: voteType,
                    }
              ),
            },
          };
        });
      },
      []
    ),
    reload: useCallback(() => {
      setAttempt((value) => value + 1);
    }, []),
    reloadCity: useCallback(() => setCityAttempt((value) => value + 1), []),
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
