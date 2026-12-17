import React, { createContext, useContext, useMemo } from 'react';
import { api, type Client } from '../api/client';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import { useMobileWebSocket } from '../hooks/useMobileWebSocket';
import { useAuthStore } from '../store/useAuthStore';

type Connection = ReturnType<typeof useMobileWebSocket>;
const ConnectionContext = createContext<Connection | null>(null);
export function ChatConnectionProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const online = useNetworkStatus();
  const client = useMemo<Client>(
    () => ({
      token: () => useAuthStore.getState().session?.tokens.accessToken ?? '',
      refresh: async () => {
        await api.get('/auth/me');
        return useAuthStore.getState().session?.tokens.accessToken ?? '';
      },
    }),
    []
  );
  const connection = useMobileWebSocket(client, online);
  return (
    <ConnectionContext.Provider value={connection}>
      {children}
    </ConnectionContext.Provider>
  );
}
export const useChatConnection = () => useContext(ConnectionContext);
