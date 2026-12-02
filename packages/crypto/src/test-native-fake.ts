// A stand-in for react-native-libsodium on a device, backed by the real libsodium. It exposes only
// what lib.native.ts of version 1.7.0 exports (of what this package uses) and keeps its limits:
// no memzero, and additional data only as a string.
import libsodium from 'libsodium-wrappers-sumo';

function requireString(additionalData: unknown): string {
  if (typeof additionalData !== 'string') throw new Error('input type not yet implemented');
  return additionalData;
}

export const nativeFake = {
  ready: libsodium.ready,
  randombytes_buf: (length: number) => libsodium.randombytes_buf(length),
  // eslint-disable-next-line max-params -- libsodium fixes this signature
  crypto_aead_xchacha20poly1305_ietf_encrypt: (
    message: Uint8Array,
    additionalData: unknown,
    _secretNonce: null,
    nonce: Uint8Array,
    key: Uint8Array,
  ) =>
    libsodium.crypto_aead_xchacha20poly1305_ietf_encrypt(message, requireString(additionalData), null, nonce, key),
  // eslint-disable-next-line max-params -- libsodium fixes this signature
  crypto_aead_xchacha20poly1305_ietf_decrypt: (
    _secretNonce: null,
    ciphertext: Uint8Array,
    additionalData: unknown,
    nonce: Uint8Array,
    key: Uint8Array,
  ) =>
    libsodium.crypto_aead_xchacha20poly1305_ietf_decrypt(null, ciphertext, requireString(additionalData), nonce, key),
  crypto_box_keypair: () => libsodium.crypto_box_keypair(),
  crypto_box_seal: (message: Uint8Array, publicKey: Uint8Array) => libsodium.crypto_box_seal(message, publicKey),
  crypto_box_seal_open: (ciphertext: Uint8Array, publicKey: Uint8Array, secretKey: Uint8Array) =>
    libsodium.crypto_box_seal_open(ciphertext, publicKey, secretKey),
  crypto_generichash: (hashLength: number, message: Uint8Array, key: Uint8Array | null) =>
    libsodium.crypto_generichash(hashLength, message, key),
};
