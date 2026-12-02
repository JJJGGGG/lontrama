import { render, screen, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { QueryProvider } from '@/hooks/QueryProvider';
import { messages } from '@/i18n';
import { CryptoSelfCheck } from './crypto-self-check';

const mockBuild = { isDevBuild: true };
jest.mock('@/config/build', () => ({
  get isDevBuild() {
    return mockBuild.isDevBuild;
  },
}));

const mockRun = jest.fn();
jest.mock('@lontrama/crypto', () => ({}));
jest.mock('../service', () => ({ createCryptoSelfCheckService: () => ({ run: mockRun }) }));

const t = messages.es.selfCheck;
const wrap = (children: ReactNode) => <QueryProvider>{children}</QueryProvider>;

describe('CryptoSelfCheck', () => {
  beforeEach(() => {
    mockBuild.isDevBuild = true;
    mockRun.mockReset();
  });

  it('shows ok when the check passes', async () => {
    mockRun.mockResolvedValue({ ok: true });
    await render(wrap(<CryptoSelfCheck />));
    await waitFor(() => expect(screen.getByText(t.ok)).toBeTruthy());
  });

  it('shows the error class when the check fails', async () => {
    mockRun.mockResolvedValue({ ok: false, errorClass: 'DecryptionError' });
    await render(wrap(<CryptoSelfCheck />));
    await waitFor(() => expect(screen.getByText(`${t.failed}: DecryptionError`)).toBeTruthy());
  });

  it('renders nothing and does not run the check in a release build', async () => {
    mockBuild.isDevBuild = false;
    await render(wrap(<CryptoSelfCheck />));
    expect(screen.queryByText(t.title)).toBeNull();
    expect(mockRun).not.toHaveBeenCalled();
  });
});
