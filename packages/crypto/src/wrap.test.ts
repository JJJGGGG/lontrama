import { DecryptionError, InvalidKeyError, MalformedEnvelopeError, UnknownVersionError } from './errors';
import { generateGroupKey, generateUserKeyPair, type PublicKey } from './keys';
import { ready } from './runtime';
import { unwrapGroupKey, wrapGroupKey } from './wrap';

beforeAll(ready);

describe('wrap and unwrap', () => {
  it('round-trips a group key for a recipient', () => {
    const recipient = generateUserKeyPair();
    const groupKey = generateGroupKey();
    const wrapped = wrapGroupKey(groupKey, recipient.publicKey);
    expect(wrapped[0]).toBe(1);
    expect(unwrapGroupKey(wrapped, recipient)).toEqual(groupKey);
  });

  it('wraps differently each time', () => {
    const recipient = generateUserKeyPair();
    const groupKey = generateGroupKey();
    expect(wrapGroupKey(groupKey, recipient.publicKey)).not.toEqual(
      wrapGroupKey(groupKey, recipient.publicKey),
    );
  });

  it('fails for another recipient', () => {
    const wrapped = wrapGroupKey(generateGroupKey(), generateUserKeyPair().publicKey);
    expect(() => unwrapGroupKey(wrapped, generateUserKeyPair())).toThrow(DecryptionError);
  });

  it('detects tampering in the sealed box', () => {
    const recipient = generateUserKeyPair();
    const wrapped = wrapGroupKey(generateGroupKey(), recipient.publicKey);
    for (const index of [1, 40, wrapped.length - 1]) {
      const tampered = wrapped.slice();
      tampered[index] = (tampered[index] ?? 0) ^ 1;
      expect(() => unwrapGroupKey(tampered, recipient)).toThrow(DecryptionError);
    }
  });

  it('rejects an unknown version, empty and wrong-length input', () => {
    const recipient = generateUserKeyPair();
    const wrapped = wrapGroupKey(generateGroupKey(), recipient.publicKey);
    const other = wrapped.slice();
    other[0] = 2;
    expect(() => unwrapGroupKey(other, recipient)).toThrow(UnknownVersionError);
    expect(() => unwrapGroupKey(new Uint8Array(0), recipient)).toThrow(MalformedEnvelopeError);
    expect(() => unwrapGroupKey(wrapped.slice(0, 50), recipient)).toThrow(MalformedEnvelopeError);
  });

  it('rejects a recipient key of the wrong length', () => {
    expect(() => wrapGroupKey(generateGroupKey(), new Uint8Array(5) as PublicKey)).toThrow(
      InvalidKeyError,
    );
  });
});
