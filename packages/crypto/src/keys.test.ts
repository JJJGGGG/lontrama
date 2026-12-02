import libsodium from 'libsodium-wrappers-sumo';
import { InvalidKeyError } from './errors';
import {
  generateGroupKey,
  generateUserKeyPair,
  groupKeyFromBytes,
  publicKeyFromBytes,
  secretKeyFromBytes,
  wipe,
} from './keys';
import { ready } from './runtime';
import { fromHex } from './test-helpers';

beforeAll(ready);

describe('key generation', () => {
  it('makes 32-byte keys that differ each time', () => {
    const a = generateGroupKey();
    expect(a).toHaveLength(32);
    expect(a).not.toEqual(generateGroupKey());
    const pair = generateUserKeyPair();
    expect(pair.publicKey).toHaveLength(32);
    expect(pair.secretKey).toHaveLength(32);
  });

  // RFC 7748 section 6.1, Alice's X25519 key pair.
  it('derives the RFC 7748 public key from the secret key', () => {
    const secret = fromHex('77076d0a7318a57d3c16c17251b26645df4c2f87ebc0992ab177fba51db92c2a');
    const expected = '8520f0098930a754748b7ddcb43ef75a0dbf3a0d26381af4eba4a98eaa9b4e6a';
    expect(libsodium.crypto_scalarmult_base(secret)).toEqual(fromHex(expected));
  });

  it('matches the public key of a generated pair', () => {
    const pair = generateUserKeyPair();
    expect(libsodium.crypto_scalarmult_base(pair.secretKey)).toEqual(pair.publicKey);
  });
});

describe('key validation', () => {
  it.each([0, 16, 31, 33, 64])('rejects a %i-byte key', (length) => {
    const bad = new Uint8Array(length);
    expect(() => publicKeyFromBytes(bad)).toThrow(InvalidKeyError);
    expect(() => secretKeyFromBytes(bad)).toThrow(InvalidKeyError);
    expect(() => groupKeyFromBytes(bad)).toThrow(InvalidKeyError);
  });

  it('accepts 32 bytes', () => {
    expect(groupKeyFromBytes(new Uint8Array(32))).toHaveLength(32);
  });
});

describe('wipe', () => {
  it('zeroes the buffer', () => {
    const key = generateGroupKey();
    wipe(key);
    expect(key.every((byte) => byte === 0)).toBe(true);
  });
});
