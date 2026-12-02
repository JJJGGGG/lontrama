// The libsodium calls this package uses. sodium.ts (Node, Jest) and
// sodium.native.ts (React Native) both provide exactly this surface, so no
// other file depends on which backend is loaded.
export interface SodiumBackend {
  randombytes_buf(length: number): Uint8Array;
  crypto_aead_xchacha20poly1305_ietf_encrypt(
    message: Uint8Array,
    additionalData: Uint8Array | null,
    secretNonce: null,
    publicNonce: Uint8Array,
    key: Uint8Array,
  ): Uint8Array;
  // Throws when authentication fails.
  crypto_aead_xchacha20poly1305_ietf_decrypt(
    secretNonce: null,
    ciphertext: Uint8Array,
    additionalData: Uint8Array | null,
    publicNonce: Uint8Array,
    key: Uint8Array,
  ): Uint8Array;
  crypto_box_keypair(): { publicKey: Uint8Array; privateKey: Uint8Array };
  crypto_box_seal(message: Uint8Array, publicKey: Uint8Array): Uint8Array;
  // Throws when the box can't be opened with this key pair.
  crypto_box_seal_open(
    ciphertext: Uint8Array,
    publicKey: Uint8Array,
    secretKey: Uint8Array,
  ): Uint8Array;
  crypto_generichash(hashLength: number, message: Uint8Array, key: null): Uint8Array;
  crypto_scalarmult_base(secretKey: Uint8Array): Uint8Array;
  memzero(buffer: Uint8Array): void;
}
