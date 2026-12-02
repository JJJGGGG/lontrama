import type { GroupKey, PublicKey, SecretKey } from '@lontrama/crypto';
import type { SelfCheckFixtures } from '@lontrama/crypto/self-check-fixtures';
import type { CryptoPort } from './checks';
import { createCryptoSelfCheckService } from './service';

const text = (value: string) => Array.from(new TextEncoder().encode(value));

const fixtures: SelfCheckFixtures = {
  fingerprint: { publicKeyBytes: [9, 9], display: 'abcd', qr: 'efgh' },
  envelope: { groupKeyBytes: [5, 5], sealedBytes: text('fixed'), plaintext: 'fixed' },
};

// An identity "cipher": enough to drive every check without libsodium.
function fakeCrypto(overrides: Partial<CryptoPort> = {}) {
  const wiped: Uint8Array[] = [];
  const secretKey = new Uint8Array([7, 7]) as unknown as SecretKey;
  const publicKey = new Uint8Array([8, 8]) as unknown as PublicKey;
  let keysMade = 0;
  const crypto: CryptoPort = {
    ready: async () => {},
    generateGroupKey: () => new Uint8Array([1, 2, ++keysMade]) as unknown as GroupKey,
    generateUserKeyPair: () => ({ publicKey, secretKey }),
    groupKeyFromBytes: (bytes) => bytes as GroupKey,
    publicKeyFromBytes: (bytes) => bytes as PublicKey,
    encrypt: (_key, plaintext) => plaintext,
    decrypt: (_key, envelope) => envelope,
    wrapGroupKey: (key) => Uint8Array.from(key),
    unwrapGroupKey: (wrapped) => Uint8Array.from(wrapped) as unknown as GroupKey,
    fingerprint: () => ({ display: 'abcd', qr: 'efgh' }),
    wipe: (buffer) => void wiped.push(buffer),
    ...overrides,
  };
  return { crypto, wiped, secretKey };
}

const run = (crypto: CryptoPort) => createCryptoSelfCheckService(crypto, fixtures).run();

function fail(name: string): never {
  const error = new Error('secret details');
  error.name = name;
  throw error;
}

describe('createCryptoSelfCheckService', () => {
  it('reports ok when every check passes, and wipes every key', async () => {
    const { crypto, wiped, secretKey } = fakeCrypto();
    await expect(run(crypto)).resolves.toEqual({ ok: true });
    // two random keys; round-trip key; unwrapped key, group key and secret key; fixed-envelope key
    expect(wiped).toHaveLength(7);
    expect(wiped).toContain(secretKey);
  });

  it.each<[string, Partial<CryptoPort>]>([
    ['round-trip', { encrypt: () => new Uint8Array(text('other')) }],
    ['wrap', { unwrapGroupKey: () => new Uint8Array([0]) as unknown as GroupKey }],
    ['fingerprint', { fingerprint: () => ({ display: 'abcd', qr: 'other' }) }],
    ['fingerprint', { fingerprint: () => ({ display: 'other', qr: 'efgh' }) }],
  ])('names the %s check when its values differ', async (check, overrides) => {
    await expect(run(fakeCrypto(overrides).crypto)).resolves.toEqual({ ok: false, check, errorClass: 'Mismatch' });
  });

  it.each([
    ['are equal', [[1], [1]]],
    ['start with an all-zero one', [[0], [1]]],
    ['end with an all-zero one', [[1], [0]]],
  ])('names the random-keys check when two group keys %s, and wipes both', async (_case, keys) => {
    const made = keys.map((key) => new Uint8Array(key) as unknown as GroupKey);
    let next = 0;
    const { crypto, wiped } = fakeCrypto({ generateGroupKey: () => made[next++]! });
    await expect(run(crypto)).resolves.toEqual({ ok: false, check: 'random-keys', errorClass: 'Mismatch' });
    expect(wiped).toHaveLength(2);
    expect(wiped).toEqual(expect.arrayContaining(made));
  });

  it('wipes the first random key when making the second one throws', async () => {
    let calls = 0;
    const first = new Uint8Array([1]) as unknown as GroupKey;
    const { crypto, wiped } = fakeCrypto({ generateGroupKey: () => (++calls === 1 ? first : fail('RangeError')) });
    await expect(run(crypto)).resolves.toEqual({ ok: false, check: 'random-keys', errorClass: 'RangeError' });
    expect(wiped).toEqual([first]);
  });

  it('names the fixed-envelope check when the Node envelope decrypts to something else', async () => {
    const { crypto } = fakeCrypto({
      decrypt: (key, envelope) => (key[0] === 5 ? new Uint8Array(text('other')) : envelope),
    });
    await expect(run(crypto)).resolves.toEqual({ ok: false, check: 'fixed-envelope', errorClass: 'Mismatch' });
  });

  it('names a failing ready() and runs nothing after it', async () => {
    const generateGroupKey = jest.fn();
    const { crypto } = fakeCrypto({ ready: async () => fail('TypeError'), generateGroupKey });
    await expect(run(crypto)).resolves.toEqual({ ok: false, check: 'ready', errorClass: 'TypeError' });
    expect(generateGroupKey).not.toHaveBeenCalled();
  });

  it('reports only check and class when unwrapping throws, and still wipes both keys', async () => {
    const { crypto, wiped, secretKey } = fakeCrypto({ unwrapGroupKey: () => fail('DecryptionError') });
    const result = await run(crypto);
    expect(result).toEqual({ ok: false, check: 'wrap', errorClass: 'DecryptionError' });
    expect(JSON.stringify(result)).not.toContain('secret');
    expect(wiped).toHaveLength(5); // two random keys, round-trip key, then the group key and secret key
    expect(wiped).toContain(secretKey);
  });

  it('wipes the fixed key when decrypting the fixed envelope throws', async () => {
    const { crypto, wiped } = fakeCrypto({
      decrypt: (key, envelope) => (key[0] === 5 ? fail('DecryptionError') : envelope),
    });
    await expect(run(crypto)).resolves.toMatchObject({ check: 'fixed-envelope', errorClass: 'DecryptionError' });
    expect(wiped.at(-1)).toEqual(new Uint8Array([5, 5]));
  });
});
