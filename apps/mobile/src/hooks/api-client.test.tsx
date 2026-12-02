import { renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { ApiClientProvider, useApiClient } from './api-client';

describe('useApiClient', () => {
  it('throws without a provider', async () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    await expect(renderHook(() => useApiClient())).rejects.toThrow('ApiClientProvider');
    spy.mockRestore();
  });

  it('returns the client the provider creates', async () => {
    const wrapper = ({ children }: { children: ReactNode }) => (
      <ApiClientProvider baseUrl="http://api.test">{children}</ApiClientProvider>
    );
    const { result } = await renderHook(() => useApiClient(), { wrapper });
    expect(typeof result.current.get).toBe('function');
  });
});
