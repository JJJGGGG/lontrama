import { ENVELOPE_VERSION } from './constants';
import { toHex } from './encoding';
import { decrypt, encrypt } from './envelope';
import {
  DecryptionError,
  InvalidKeyError,
  MalformedEnvelopeError,
  UnknownVersionError,
} from './errors';
import { generateGroupKey, groupKeyFromBytes, type GroupKey } from './keys';
import { getSodium, ready } from './runtime';
import { bytes, fromHex } from './test-helpers';

beforeAll(ready);

describe('encrypt and decrypt', () => {
  it('round-trips bytes', () => {
    const key = generateGroupKey();
    const message = bytes('dinner at 8');
    const envelope = encrypt(key, message);
    expect(envelope[0]).toBe(ENVELOPE_VERSION);
    expect(decrypt(key, envelope)).toEqual(message);
  });

  it('round-trips an empty message', () => {
    const key = generateGroupKey();
    expect(decrypt(key, encrypt(key, new Uint8Array(0)))).toEqual(new Uint8Array(0));
  });

  it('uses a fresh nonce each time', () => {
    const key = generateGroupKey();
    const a = encrypt(key, bytes('x'));
    const b = encrypt(key, bytes('x'));
    expect(a.subarray(1, 25)).not.toEqual(b.subarray(1, 25));
  });

  it('fails with the wrong key', () => {
    const envelope = encrypt(generateGroupKey(), bytes('secret'));
    expect(() => decrypt(generateGroupKey(), envelope)).toThrow(DecryptionError);
  });

  it('rejects a key of the wrong length', () => {
    const bad = new Uint8Array(16) as GroupKey;
    expect(() => encrypt(bad, bytes('x'))).toThrow(InvalidKeyError);
    expect(() => decrypt(bad, new Uint8Array(60))).toThrow(InvalidKeyError);
  });
});

describe('tamper detection', () => {
  let key: GroupKey;
  let envelope: Uint8Array;
  beforeAll(() => {
    key = generateGroupKey();
    envelope = encrypt(key, bytes('meet at the pier'));
  });

  it.each(['nonce', 'ciphertext', 'tag'])('detects a flipped byte in the %s', (part) => {
    const index = { nonce: 5, ciphertext: 30, tag: envelope.length - 1 }[part] ?? 0;
    const tampered = envelope.slice();
    tampered[index] = (tampered[index] ?? 0) ^ 1;
    expect(() => decrypt(key, tampered)).toThrow(DecryptionError);
  });

  it('binds the version byte as additional data', () => {
    // Decrypting with a different version byte as additional data must fail.
    const sodium = getSodium();
    expect(() =>
      sodium.crypto_aead_xchacha20poly1305_ietf_decrypt(
        null,
        envelope.subarray(25),
        new Uint8Array([0x02]),
        envelope.subarray(1, 25),
        key,
      ),
    ).toThrow();
  });

  it('rejects an unknown version before decrypting', () => {
    const other = envelope.slice();
    other[0] = 0x02;
    expect(() => decrypt(key, other)).toThrow(UnknownVersionError);
  });

  it('rejects empty and truncated input', () => {
    expect(() => decrypt(key, new Uint8Array(0))).toThrow(MalformedEnvelopeError);
    expect(() => decrypt(key, envelope.slice(0, 40))).toThrow(MalformedEnvelopeError);
  });

  it('never puts key material in an error message', () => {
    const secretKey = groupKeyFromBytes(new Uint8Array(32).fill(0xab));
    const hex = 'abab';
    const messages: string[] = [];
    for (const attempt of [
      () => decrypt(secretKey, envelope),
      () => decrypt(secretKey, new Uint8Array(0)),
      () => decrypt(secretKey, Uint8Array.of(9, ...envelope.slice(1))),
    ]) {
      try {
        attempt();
      } catch (error) {
        messages.push(String(error instanceof Error ? error.message : error));
      }
    }
    expect(messages).toHaveLength(3);
    for (const message of messages) {
      expect(message).not.toContain(hex);
    }
  });
});

describe('known vectors', () => {
  // draft-irtf-cfrg-xchacha, appendix A.3.1, through libsodium directly
  // because our envelope uses random nonces.
  it('matches the XChaCha20-Poly1305 test vector', () => {
    const key = fromHex('808182838485868788898a8b8c8d8e8f909192939495969798999a9b9c9d9e9f');
    const nonce = fromHex('404142434445464748494a4b4c4d4e4f5051525354555657');
    const aad = fromHex('50515253c0c1c2c3c4c5c6c7');
    const plaintext = bytes(
      "Ladies and Gentlemen of the class of '99: If I could offer you only one tip for the future, sunscreen would be it.",
    );
    const sealed = getSodium().crypto_aead_xchacha20poly1305_ietf_encrypt(
      plaintext,
      aad,
      null,
      nonce,
      key,
    );
    const tag = sealed.subarray(sealed.length - 16);
    expect(toHex(tag)).toBe('c0875924c1c7987947deafd8780acf49');
    expect(toHex(sealed.subarray(0, 16))).toBe(
      'bd6d179d3e83d43b9576579493c0e939',
    );
  });
});
