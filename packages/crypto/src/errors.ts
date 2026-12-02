// Messages are fixed strings: they never include key material, lengths of
// secrets or plaintext.
export class CryptoNotReadyError extends Error {
  override name = 'CryptoNotReadyError';
  constructor() {
    super('Crypto is not ready: await ready() first.');
  }
}

export class InvalidKeyError extends Error {
  override name = 'InvalidKeyError';
  constructor() {
    super('Invalid key.');
  }
}

export class MalformedEnvelopeError extends Error {
  override name = 'MalformedEnvelopeError';
  constructor() {
    super('Malformed envelope.');
  }
}

export class UnknownVersionError extends Error {
  override name = 'UnknownVersionError';
  constructor() {
    super('Unknown envelope version.');
  }
}

// Wrong key and tampered data fail the same authentication check, so they
// can't be told apart.
export class DecryptionError extends Error {
  override name = 'DecryptionError';
  constructor() {
    super('Decryption failed: wrong key or tampered ciphertext.');
  }
}
