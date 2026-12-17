import { useCallback, useEffect, useRef, useState } from 'react';
import { api, type ApiResponse } from '../api/client';
import type { ReportItem } from '../types/report';

type CursorPage = { data: ReportItem[]; nextKey: string | null };

export function useMyReports(statuses: string[], categories: string[]) {
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [nextKey, setNextKey] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const request = useRef<AbortController | null>(null);
  const refreshRequested = useRef(false);
  const moreInFlight = useRef(false);
  const liveRequest = useRef<AbortController | null>(null);
  const loadedPages = useRef(1);
  const statusFilter = statuses.join(',');
  const categoryFilter = categories.join(',');

  useEffect(() => {
    const controller = new AbortController();
    liveRequest.current?.abort();
    loadedPages.current = 1;
    request.current?.abort();
    request.current = controller;
    const isRefresh = refreshRequested.current;
    refreshRequested.current = false;
    moreInFlight.current = false;

    async function load() {
      await Promise.resolve();
      if (controller.signal.aborted) return;
      setError('');
      setNextKey(null);
      setLoading(!isRefresh);
      setRefreshing(isRefresh);
      setLoadingMore(false);
      try {
        const response: { data: ApiResponse<CursorPage> } = await api.get<
          ApiResponse<CursorPage>
        >('/reports', {
          params: {
            cursorMode: true,
            limit: 20,
            statuses: statusFilter || undefined,
            categories: categoryFilter || undefined,
          },
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        setReports(
          response.data.data.data.filter((item) => item.status !== 'deleted')
        );
        setNextKey(response.data.data.nextKey);
      } catch {
        if (!controller.signal.aborted) {
          if (!isRefresh) setReports([]);
          setError('No se pudieron cargar tus reportes. Intenta de nuevo.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    }
    void load();
    return () => {
      controller.abort();
      request.current?.abort();
      liveRequest.current?.abort();
    };
  }, [statusFilter, categoryFilter, revision]);

  const refresh = useCallback(() => {
    refreshRequested.current = true;
    setRevision((value) => value + 1);
  }, []);

  const refreshLive = useCallback(() => {
    if (loading || refreshing || moreInFlight.current || liveRequest.current)
      return;
    const controller = new AbortController();
    liveRequest.current = controller;
    async function loadVisiblePages() {
      const fresh: ReportItem[] = [];
      let cursor: string | null = null;
      for (let page = 0; page < loadedPages.current; page += 1) {
        const response: { data: ApiResponse<CursorPage> } = await api.get<
          ApiResponse<CursorPage>
        >('/reports', {
          params: {
            cursorMode: true,
            limit: 20,
            lastKey: cursor || undefined,
            statuses: statusFilter || undefined,
            categories: categoryFilter || undefined,
          },
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        fresh.push(
          ...response.data.data.data.filter((item) => item.status !== 'deleted')
        );
        cursor = response.data.data.nextKey;
        if (!cursor) break;
      }
      if (controller.signal.aborted) return;
      setReports([
        ...new Map(fresh.map((item) => [item.reportId, item])).values(),
      ]);
      setNextKey(cursor);
      setError('');
    }
    void loadVisiblePages()
      .catch(() => undefined)
      .finally(() => {
        if (liveRequest.current === controller) liveRequest.current = null;
      });
  }, [loading, refreshing, statusFilter, categoryFilter]);

  const loadMore = useCallback(() => {
    if (
      !nextKey ||
      loading ||
      refreshing ||
      moreInFlight.current ||
      request.current?.signal.aborted
    )
      return;
    const controller = new AbortController();
    liveRequest.current?.abort();
    request.current?.abort();
    request.current = controller;
    moreInFlight.current = true;
    setLoadingMore(true);
    setError('');
    void api
      .get<ApiResponse<CursorPage>>('/reports', {
        params: {
          cursorMode: true,
          limit: 20,
          lastKey: nextKey,
          statuses: statusFilter || undefined,
          categories: categoryFilter || undefined,
        },
        signal: controller.signal,
      })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        loadedPages.current += 1;
        setReports((old) => {
          const ids = new Set(old.map((item) => item.reportId));
          return [
            ...old,
            ...data.data.data.filter(
              (item) => item.status !== 'deleted' && !ids.has(item.reportId)
            ),
          ];
        });
        setNextKey(data.data.nextKey);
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
  }, [nextKey, loading, refreshing, statusFilter, categoryFilter]);

  return {
    reports,
    loading,
    refreshing,
    loadingMore,
    error,
    refresh,
    refreshLive,
    loadMore,
  };
}
