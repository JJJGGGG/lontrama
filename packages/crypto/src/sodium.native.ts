// React Native backend. Metro picks this file instead of sodium.ts. react-native-libsodium's types
// describe its web build, so they don't show where the device differs: it has no memzero, and its
// AEAD calls take the additional data only as a string. sodium.native.test.ts holds this backend to
// the Node one.
import libsodium from 'react-native-libsodium';
import type { SodiumBackend } from './sodium-types';

// The device turns the string back into UTF-8 bytes, which equals the input only for ASCII.
function asText(additionalData: Uint8Array | null): string {
  const bytes = Array.from(additionalData ?? []);
  if (bytes.some((byte) => byte > 0x7f)) throw new Error('Additional data must be ASCII on this platform.');
  return String.fromCharCode(...bytes);
}

// Zeroes the caller's buffer only; it can't reach copies the native library made.
function memzero(buffer: Uint8Array): void {
  buffer.fill(0);
}

const aead: Pick<
  SodiumBackend,
  'crypto_aead_xchacha20poly1305_ietf_encrypt' | 'crypto_aead_xchacha20poly1305_ietf_decrypt'
> = {
  // eslint-disable-next-line max-params -- libsodium fixes this signature
  crypto_aead_xchacha20poly1305_ietf_encrypt: (message, additionalData, secretNonce, nonce, key) =>
    libsodium.crypto_aead_xchacha20poly1305_ietf_encrypt(message, asText(additionalData), secretNonce, nonce, key),
  // eslint-disable-next-line max-params -- libsodium fixes this signature
  crypto_aead_xchacha20poly1305_ietf_decrypt: (secretNonce, ciphertext, additionalData, nonce, key) =>
    libsodium.crypto_aead_xchacha20poly1305_ietf_decrypt(secretNonce, ciphertext, asText(additionalData), nonce, key),
};

export async function loadSodium(): Promise<SodiumBackend> {
  await libsodium.ready;
  return {
    ...aead,
    randombytes_buf: (length) => libsodium.randombytes_buf(length),
    crypto_box_keypair: () => libsodium.crypto_box_keypair(),
    crypto_box_seal: (message, publicKey) => libsodium.crypto_box_seal(message, publicKey),
    crypto_box_seal_open: (ciphertext, publicKey, secretKey) =>
      libsodium.crypto_box_seal_open(ciphertext, publicKey, secretKey),
    crypto_generichash: (hashLength, message, key) => libsodium.crypto_generichash(hashLength, message, key),
    memzero,
  };
}
