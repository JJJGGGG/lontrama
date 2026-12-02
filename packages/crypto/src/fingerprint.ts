import { FINGERPRINT_BYTES, FINGERPRINT_DOMAIN } from './constants';
import { toBase64Url, toHex } from './encoding';
import { requireKey, type PublicKey } from './keys';
import { getSodium } from './runtime';

export interface Fingerprint {
  // 10 groups of 4 hex digits (first 20 bytes of the hash), for reading aloud.
  display: string;
  // The full 32-byte hash as base64url without padding, for the QR code.
  qr: string;
}

// BLAKE2b-256 over the domain prefix and the raw public key.
export function fingerprint(publicKey: PublicKey): Fingerprint {
  requireKey(publicKey);
  // The domain prefix is ASCII, so char codes are its bytes.
  const domain = Uint8Array.from(FINGERPRINT_DOMAIN, (char) => char.charCodeAt(0));
  const input = new Uint8Array(domain.length + publicKey.length);
  input.set(domain, 0);
  input.set(publicKey, domain.length);
  const hash = getSodium().crypto_generichash(FINGERPRINT_BYTES, input, null);
  const groups = toHex(hash.subarray(0, 20)).match(/.{4}/g) ?? [];
  return { display: groups.join(' '), qr: toBase64Url(hash) };
}
