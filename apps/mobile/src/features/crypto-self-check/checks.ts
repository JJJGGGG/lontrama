import type { Fingerprint, GroupKey, PublicKey, UserKeyPair } from '@lontrama/crypto';
import type { SelfCheckFixtures } from '@lontrama/crypto/self-check-fixtures';
import { sameBytes } from './model';

/** The @lontrama/crypto functions the checks use, passed in so tests don't load libsodium. */
export interface CryptoPort {
  ready(): Promise<void>;
  generateGroupKey(): GroupKey;
  generateUserKeyPair(): UserKeyPair;
  groupKeyFromBytes(bytes: Uint8Array): GroupKey;
  publicKeyFromBytes(bytes: Uint8Array): PublicKey;
  encrypt(key: GroupKey, plaintext: Uint8Array): Uint8Array;
  decrypt(key: GroupKey, envelope: Uint8Array): Uint8Array;
  wrapGroupKey(groupKey: GroupKey, recipient: PublicKey): Uint8Array;
  unwrapGroupKey(wrapped: Uint8Array, recipient: UserKeyPair): GroupKey;
  fingerprint(publicKey: PublicKey): Fingerprint;
  wipe(buffer: Uint8Array): void;
}

const PROBE = 'lontrama self-check';

function decryptsTo(crypto: CryptoPort, key: GroupKey, envelope: Uint8Array, expected: string): boolean {
  return new TextDecoder().decode(crypto.decrypt(key, envelope)) === expected;
}

export function roundTripPasses(crypto: CryptoPort): boolean {
  const key = crypto.generateGroupKey();
  try {
    return decryptsTo(crypto, key, crypto.encrypt(key, new TextEncoder().encode(PROBE)), PROBE);
  } finally {
    crypto.wipe(key);
  }
}

function unwrapsToSame(crypto: CryptoPort, key: GroupKey, pair: UserKeyPair): boolean {
  const unwrapped = crypto.unwrapGroupKey(crypto.wrapGroupKey(key, pair.publicKey), pair);
  try {
    return sameBytes(unwrapped, key);
  } finally {
    crypto.wipe(unwrapped);
  }
}

export function wrapPasses(crypto: CryptoPort): boolean {
  const pair = crypto.generateUserKeyPair();
  try {
    const key = crypto.generateGroupKey();
    try {
      return unwrapsToSame(crypto, key, pair);
    } finally {
      crypto.wipe(key);
    }
  } finally {
    crypto.wipe(pair.secretKey);
  }
}

export function fingerprintPasses(crypto: CryptoPort, expected: SelfCheckFixtures['fingerprint']): boolean {
  const publicKey = crypto.publicKeyFromBytes(Uint8Array.from(expected.publicKeyBytes));
  const actual = crypto.fingerprint(publicKey);
  return actual.display === expected.display && actual.qr === expected.qr;
}

export function fixedEnvelopePasses(crypto: CryptoPort, fixture: SelfCheckFixtures['envelope']): boolean {
  const key = crypto.groupKeyFromBytes(Uint8Array.from(fixture.groupKeyBytes));
  try {
    return decryptsTo(crypto, key, Uint8Array.from(fixture.sealedBytes), fixture.plaintext);
  } finally {
    crypto.wipe(key);
  }
}
