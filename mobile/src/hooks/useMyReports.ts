import { useCallback, useEffect, useRef, useState } from 'react';
import { api, type ApiResponse } from '../api/client';
import type { PaginatedReports, ReportItem } from '../types/report';

export function useMyReports(status?: string, category?: string) {
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [nextPage, setNextPage] = useState<number | null>(null);
  const [revision, setRevision] = useState(0);
  const request = useRef<AbortController | null>(null);
  const refreshRequested = useRef(false);
  const moreInFlight = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    request.current?.abort();
    request.current = controller;
    const isRefresh = refreshRequested.current;
    moreInFlight.current = false;
    refreshRequested.current = false;
    async function fetchFirstPage() {
      await Promise.resolve();
      if (controller.signal.aborted) return;
      setError('');
      setNextPage(null);
      setLoading(!isRefresh);
      setRefreshing(isRefresh);
      setLoadingMore(false);
      try {
        const { data } = await api.get<ApiResponse<PaginatedReports>>(
          '/reports',
          {
            params: { page: 1, limit: 20, status, category },
            signal: controller.signal,
          }
        );
        if (controller.signal.aborted) return;
        setReports(data.data.data.filter((item) => item.status !== 'deleted'));
        setNextPage(data.data.pagination.hasNextPage ? 2 : null);
      } catch {
        if (!controller.signal.aborted) {
          setReports([]);
          setError(
            'No se pudieron cargar tus reportes. Desliza para reintentar.'
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    }
    void fetchFirstPage();
    return () => controller.abort();
  }, [status, category, revision]);

  const refresh = useCallback(() => {
    refreshRequested.current = true;
    setRevision((value) => value + 1);
  }, []);

  const loadMore = useCallback(() => {
    if (
      !nextPage ||
      loading ||
      refreshing ||
      loadingMore ||
      moreInFlight.current
    )
      return;
    const previous = request.current;
    if (!previous || previous.signal.aborted) return;
    // Claim the request slot synchronously to prevent repeated onEndReached calls.
    const controller = new AbortController();
    previous.abort();
    request.current = controller;
    moreInFlight.current = true;
    setLoadingMore(true);
    setError('');
    void api
      .get<ApiResponse<PaginatedReports>>('/reports', {
        params: { page: nextPage, limit: 20, status, category },
        signal: controller.signal,
      })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        setReports((old) => {
          const ids = new Set(old.map((item) => item.reportId));
          return [
            ...old,
            ...data.data.data.filter(
              (item) => item.status !== 'deleted' && !ids.has(item.reportId)
            ),
          ];
        });
        setNextPage(data.data.pagination.hasNextPage ? nextPage + 1 : null);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError('No se pudo cargar la siguiente página. Intenta de nuevo.');
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          moreInFlight.current = false;
          setLoadingMore(false);
        }
      });
  }, [nextPage, loading, refreshing, loadingMore, status, category]);

  useEffect(() => () => request.current?.abort(), []);
  return {
    reports,
    loading,
    refreshing,
    loadingMore,
    error,
    refresh,
    loadMore,
  };
}
