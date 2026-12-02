import { renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { ApiClientProvider } from '@/hooks/api-client';
import { QueryProvider } from '@/hooks/QueryProvider';
import { useHealth } from './hooks';

function wrapper({ children }: { children: ReactNode }) {
  return (
    <QueryProvider>
      <ApiClientProvider baseUrl="http://api.test">{children}</ApiClientProvider>
    </QueryProvider>
  );
}

const originalFetch = global.fetch;
afterEach(() => {
  global.fetch = originalFetch;
});

function stubFetch(status: number, body: unknown) {
  global.fetch = jest.fn(async () => ({ ok: status < 300, status, json: async () => body })) as unknown as typeof fetch;
}

describe('useHealth', () => {
  it('returns the health status from the API', async () => {
    stubFetch(200, { status: 'ok', version: '1.0.0' });
    const { result } = await renderHook(() => useHealth(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual({ status: 'ok', version: '1.0.0' });
  });

  it('exposes the error when the API answers 503', async () => {
    stubFetch(503, { statusCode: 503, message: 'Service Unavailable', requestId: 'r1' });
    const { result } = await renderHook(() => useHealth(), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toMatchObject({ problem: 'server' });
  });
});
