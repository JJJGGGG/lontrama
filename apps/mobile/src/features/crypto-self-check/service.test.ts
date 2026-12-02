import type { GroupKey } from '@lontrama/crypto';
import { createCryptoSelfCheckService, type CryptoPort } from './service';

const KEY = new Uint8Array([1, 2, 3]) as unknown as GroupKey;

function fakeCrypto(overrides: Partial<CryptoPort> = {}): CryptoPort {
  return {
    ready: async () => {},
    generateGroupKey: () => KEY,
    encrypt: (_key, plaintext) => plaintext,
    decrypt: (_key, envelope) => envelope,
    wipe: jest.fn(),
    ...overrides,
  };
}

describe('createCryptoSelfCheckService', () => {
  it('reports ok after a round trip and wipes the key', async () => {
    const crypto = fakeCrypto();
    await expect(createCryptoSelfCheckService(crypto).run()).resolves.toEqual({ ok: true });
    expect(crypto.wipe).toHaveBeenCalledWith(KEY);
  });

  it('reports a mismatch when decryption returns something else', async () => {
    const crypto = fakeCrypto({ decrypt: () => new TextEncoder().encode('other') });
    await expect(createCryptoSelfCheckService(crypto).run()).resolves.toEqual({
      ok: false,
      errorClass: 'RoundTripMismatch',
    });
    expect(crypto.wipe).toHaveBeenCalled();
  });

  it('reports only the error class, never the message, and still wipes the key', async () => {
    class DecryptionError extends Error {
      override name = 'DecryptionError';
    }
    const crypto = fakeCrypto({
      decrypt: () => {
        throw new DecryptionError('secret details');
      },
    });
    const result = await createCryptoSelfCheckService(crypto).run();
    expect(result).toEqual({ ok: false, errorClass: 'DecryptionError' });
    expect(JSON.stringify(result)).not.toContain('secret');
    expect(crypto.wipe).toHaveBeenCalledWith(KEY);
  });

  it('reports a failure of ready()', async () => {
    const crypto = fakeCrypto({
      ready: async () => {
        throw new TypeError('no native module');
      },
    });
    await expect(createCryptoSelfCheckService(crypto).run()).resolves.toEqual({ ok: false, errorClass: 'TypeError' });
  });
});
