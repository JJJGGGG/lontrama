import { toBase64Url, toHex } from './encoding';
import { fingerprint } from './fingerprint';
import { generateUserKeyPair, publicKeyFromBytes } from './keys';
import { getSodium, ready } from './runtime';
import { bytes, fromHex } from './test-helpers';

beforeAll(ready);

describe('fingerprint', () => {
  it('is 10 groups of 4 hex digits', () => {
    const { display } = fingerprint(generateUserKeyPair().publicKey);
    expect(display).toMatch(/^([0-9a-f]{4} ){9}[0-9a-f]{4}$/);
  });

  it('is stable for a key and differs between keys', () => {
    const a = generateUserKeyPair().publicKey;
    expect(fingerprint(a)).toEqual(fingerprint(a));
    expect(fingerprint(a).qr).not.toEqual(fingerprint(generateUserKeyPair().publicKey).qr);
  });

  it('is the domain-separated BLAKE2b-256 hash', () => {
    const key = publicKeyFromBytes(new Uint8Array(32).fill(7));
    const hash = getSodium().crypto_generichash(
      32,
      Uint8Array.from([...bytes('lontrama/fingerprint/v1'), ...key]),
      null,
    );
    const result = fingerprint(key);
    expect(result.qr).toBe(toBase64Url(hash));
    expect(result.display.replace(/ /g, '')).toBe(toHex(hash.subarray(0, 20)));
    expect(result.qr).toHaveLength(43);
  });

  it('matches the BLAKE2b-256 empty-input vector', () => {
    const digest = getSodium().crypto_generichash(32, new Uint8Array(0), null);
    expect(digest).toEqual(
      fromHex('0e5751c026e543b2e8ab2eb06099daa1d1e5df47778f7787faab45cdf12fe3a8'),
    );
  });
});

describe('base64url', () => {
  // RFC 4648 section 10, without padding.
  it.each([
    ['', ''],
    ['f', 'Zg'],
    ['fo', 'Zm8'],
    ['foo', 'Zm9v'],
    ['foob', 'Zm9vYg'],
    ['fooba', 'Zm9vYmE'],
    ['foobar', 'Zm9vYmFy'],
  ])('encodes %j', (input, expected) => {
    expect(toBase64Url(bytes(input))).toBe(expected);
  });

  it('uses the URL-safe alphabet', () => {
    expect(toBase64Url(Uint8Array.of(0xfb, 0xff))).toBe('-_8');
  });
});
