import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { wsUrl, type Client } from '../api/client';
import { useChatStore } from '../store/useChatStore';
import { useReportUpdates } from '../store/useReportUpdates';

type SocketState = 'offline' | 'connecting' | 'connected';
type Incoming = {
  type?: string;
  event?: string;
  text?: string;
  message?: string;
  data?: { message?: string };
  suggestedActions?: unknown;
};

export function useMobileWebSocket(client: Client, online: boolean) {
  const socket = useRef<WebSocket | null>(null);
  const responseTimeout = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  );
  const [state, setState] = useState<SocketState>('offline');
  const [typing, setTyping] = useState(false);
  const [foreground, setForeground] = useState(
    AppState.currentState !== 'background' &&
      AppState.currentState !== 'inactive'
  );
  const append = useChatStore((store) => store.append);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) =>
      setForeground(next === 'active')
    );
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!online || !foreground) return;
    let closed = false;
    let attempt = 0;
    let reconnect: ReturnType<typeof setTimeout> | undefined;
    let heartbeat: ReturnType<typeof setInterval> | undefined;
    let connectionTimeout: ReturnType<typeof setTimeout> | undefined;
    let current: WebSocket | undefined;
    let lastPong = 0;
    let opened = false;

    function schedule() {
      if (closed || reconnect) return;
      setState('connecting');
      const delay = Math.min(
        30000,
        1000 * 2 ** Math.min(attempt++, 5) + Math.random() * 500
      );
      reconnect = setTimeout(() => {
        reconnect = undefined;
        void connect();
      }, delay);
    }

    async function connect() {
      if (closed) return;
      setState('connecting');
      try {
        const token =
          attempt > 0 && !opened
            ? await client.refresh().catch(() => client.token())
            : client.token();
        if (closed) return;
        const localDevelopment =
          __DEV__ && process.env.EXPO_PUBLIC_HALO_LOCAL === '1';
        if (
          !/^wss:\/\//i.test(wsUrl) &&
          !(localDevelopment && /^ws:\/\//i.test(wsUrl))
        ) {
          throw new Error('Se requiere WSS.');
        }
        // Browsers use the same token query parameter as the web portal.
        const browserUrl = Platform.OS === 'web' ? new URL(wsUrl) : null;
        browserUrl?.searchParams.set('token', token);
        const NativeWebSocket = WebSocket as unknown as new (
          url: string,
          protocols: undefined,
          options: { headers: Record<string, string> }
        ) => WebSocket;
        const ws = browserUrl
          ? new WebSocket(browserUrl.toString())
          : new NativeWebSocket(wsUrl, undefined, {
              headers: { Authorization: 'Bearer ' + token },
            });
        current = ws;
        socket.current = ws;
        opened = false;
        connectionTimeout = setTimeout(() => ws.close(), 15000);
        ws.onopen = () => {
          if (closed) return;
          opened = true;
          attempt = 0;
          clearTimeout(connectionTimeout);
          setState('connected');
          lastPong = Date.now();
          heartbeat = setInterval(() => {
            if (ws.readyState !== WebSocket.OPEN) return;
            if (Date.now() - lastPong >= 65000) {
              ws.close();
              return;
            }
            try {
              ws.send(JSON.stringify({ action: 'ping' }));
            } catch {
              ws.close();
            }
          }, 30000);
        };
        ws.onmessage = (event) => {
          if (closed || typeof event.data !== 'string') return;
          try {
            const frame = JSON.parse(event.data) as Incoming;
            if (frame.type === 'pong') {
              lastPong = Date.now();
              return;
            }
            const replies = Array.isArray(frame.suggestedActions)
              ? frame.suggestedActions.filter(
                  (action): action is string => typeof action === 'string'
                )
              : undefined;
            if (
              frame.type === 'message' ||
              frame.type === 'response' ||
              frame.type === 'error'
            ) {
              const text = frame.text ?? frame.message;
              if (typeof text === 'string')
                append(
                  text,
                  frame.type === 'error' ? 'system' : 'bot',
                  replies ?? []
                );
              clearTimeout(responseTimeout.current);
              responseTimeout.current = undefined;
              setTyping(false);
            } else if (
              frame.type === 'notification' &&
              (frame.event === 'REPORT_STATUS_UPDATED' ||
                frame.event === 'REPORT_CREATED')
            ) {
              useReportUpdates.getState().notify();
            } else if (
              frame.type === 'notification' &&
              typeof frame.data?.message === 'string'
            ) {
              append(frame.data.message, 'system');
            }
          } catch {
            // Invalid frames should not reset chat state.
          }
        };
        ws.onerror = () => ws.close();
        ws.onclose = () => {
          clearTimeout(connectionTimeout);
          clearInterval(heartbeat);
          if (socket.current === ws) socket.current = null;
          if (closed) return;
          clearTimeout(responseTimeout.current);
          responseTimeout.current = undefined;
          setTyping(false);
          schedule();
        };
      } catch {
        schedule();
      }
    }

    void connect();
    return () => {
      closed = true;
      clearTimeout(reconnect);
      clearTimeout(connectionTimeout);
      clearInterval(heartbeat);
      clearTimeout(responseTimeout.current);
      responseTimeout.current = undefined;
      setTyping(false);
      socket.current = null;
      current?.close();
    };
  }, [append, client, foreground, online]);

  const send = useCallback(
    (text: string) => {
      const ws = socket.current;
      const value = text.trim();
      if (
        !value ||
        !ws ||
        ws.readyState !== WebSocket.OPEN ||
        responseTimeout.current
      )
        return false;
      try {
        ws.send(JSON.stringify({ action: 'sendMessage', text: value }));
      } catch {
        return false;
      }
      append(value, 'user');
      setTyping(true);
      responseTimeout.current = setTimeout(() => {
        responseTimeout.current = undefined;
        setTyping(false);
        append(
          'No llegó una respuesta. Comprueba la conexión antes de volver a enviar.',
          'system'
        );
      }, 30000);
      return true;
    },
    [append]
  );
  return {
    state: online && foreground ? state : ('offline' as const),
    typing,
    send,
  };
}
