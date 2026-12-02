import { render, screen, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { ApiClientProvider } from '@/hooks/api-client';
import { QueryProvider } from '@/hooks/QueryProvider';
import { messages } from '@/i18n';
import { HealthStatusCard } from './health-status-card';

const t = messages.es.health;
const originalFetch = global.fetch;
afterEach(() => {
  global.fetch = originalFetch;
});

function stubFetch(status: number, body: unknown) {
  global.fetch = jest.fn(async () => ({ ok: status < 300, status, json: async () => body })) as unknown as typeof fetch;
}

const wrap = (children: ReactNode) => (
  <QueryProvider>
    <ApiClientProvider baseUrl="http://api.test">{children}</ApiClientProvider>
  </QueryProvider>
);

describe('HealthStatusCard', () => {
  it('shows the server version when the API is up', async () => {
    stubFetch(200, { status: 'ok', version: '1.2.3' });
    await render(wrap(<HealthStatusCard />));
    expect(screen.getByText(t.checking)).toBeTruthy();
    await waitFor(() => expect(screen.getByText(`${t.version}: 1.2.3`)).toBeTruthy());
    expect(screen.getByText(t.ok)).toBeTruthy();
  });

  it('explains a server error and offers a retry', async () => {
    stubFetch(503, { statusCode: 503, message: 'Service Unavailable', requestId: 'r1' });
    await render(wrap(<HealthStatusCard />));
    await waitFor(() => expect(screen.getByText(t.problem.server)).toBeTruthy());
    expect(screen.getByRole('button', { name: t.retry })).toBeTruthy();
  });

  it('explains an unreachable server', async () => {
    global.fetch = jest.fn().mockRejectedValue(new TypeError('Network request failed')) as unknown as typeof fetch;
    await render(wrap(<HealthStatusCard />));
    await waitFor(() => expect(screen.getByText(t.problem.network)).toBeTruthy());
  });

  it('explains a response that does not match the contract', async () => {
    stubFetch(200, { status: 'down' });
    await render(wrap(<HealthStatusCard />));
    await waitFor(() => expect(screen.getByText(t.problem.contract)).toBeTruthy());
  });
});
