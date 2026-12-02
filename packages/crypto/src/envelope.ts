import { ENVELOPE_VERSION, NONCE_BYTES, TAG_BYTES } from './constants';
import { DecryptionError, MalformedEnvelopeError, UnknownVersionError } from './errors';
import { requireKey, type GroupKey } from './keys';
import { getSodium } from './runtime';

const HEADER_BYTES = 1 + NONCE_BYTES;

// Layout: [version: 1][nonce: 24][ciphertext + tag]. The version byte is also
// the additional data, so swapping it makes decryption fail.
export function encrypt(key: GroupKey, plaintext: Uint8Array): Uint8Array {
  requireKey(key);
  const sodium = getSodium();
  const version = new Uint8Array([ENVELOPE_VERSION]);
  const nonce = sodium.randombytes_buf(NONCE_BYTES);
  const sealed = sodium.crypto_aead_xchacha20poly1305_ietf_encrypt(
    plaintext,
    version,
    null,
    nonce,
    key,
  );
  const envelope = new Uint8Array(HEADER_BYTES + sealed.length);
  envelope.set(version, 0);
  envelope.set(nonce, 1);
  envelope.set(sealed, HEADER_BYTES);
  return envelope;
}

export function decrypt(key: GroupKey, envelope: Uint8Array): Uint8Array {
  requireKey(key);
  const sodium = getSodium();
  const version = envelope[0];
  if (version === undefined) throw new MalformedEnvelopeError();
  if (version !== ENVELOPE_VERSION) throw new UnknownVersionError();
  if (envelope.length < HEADER_BYTES + TAG_BYTES) throw new MalformedEnvelopeError();
  try {
    return sodium.crypto_aead_xchacha20poly1305_ietf_decrypt(
      null,
      envelope.subarray(HEADER_BYTES),
      envelope.subarray(0, 1),
      envelope.subarray(1, HEADER_BYTES),
      key,
    );
  } catch {
    throw new DecryptionError();
  }
}
