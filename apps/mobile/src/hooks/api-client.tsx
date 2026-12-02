import { createContext, useContext, useState, type ReactNode } from 'react';
import { createApiClient, type ApiClient } from '@/api';

const ApiClientContext = createContext<ApiClient | undefined>(undefined);

/** Creates the one API client of the app. The only provider that may import src/api/. */
export function ApiClientProvider({ baseUrl, children }: { baseUrl: string; children: ReactNode }) {
  const [client] = useState(() => createApiClient({ baseUrl }));
  return <ApiClientContext.Provider value={client}>{children}</ApiClientContext.Provider>;
}

export function useApiClient() {
  const client = useContext(ApiClientContext);
  if (!client) throw new Error('useApiClient needs an ApiClientProvider above it');
  return client;
}
