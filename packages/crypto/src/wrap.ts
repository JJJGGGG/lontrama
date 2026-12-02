import { KEY_BYTES, SEAL_OVERHEAD_BYTES, WRAP_VERSION } from './constants';
import { DecryptionError, MalformedEnvelopeError, UnknownVersionError } from './errors';
import {
  groupKeyFromBytes,
  requireKey,
  type GroupKey,
  type PublicKey,
  type UserKeyPair,
} from './keys';
import { getSodium } from './runtime';

const WRAPPED_BYTES = 1 + KEY_BYTES + SEAL_OVERHEAD_BYTES;

// Layout: [version: 1][sealed box]. A sealed box has no additional-data slot,
// so the version byte is not authenticated, and the recipient can't tell who
// wrapped the key (docs/crypto.md).
export function wrapGroupKey(groupKey: GroupKey, recipient: PublicKey): Uint8Array {
  requireKey(groupKey);
  requireKey(recipient);
  const sealed = getSodium().crypto_box_seal(groupKey, recipient);
  const wrapped = new Uint8Array(1 + sealed.length);
  wrapped[0] = WRAP_VERSION;
  wrapped.set(sealed, 1);
  return wrapped;
}

export function unwrapGroupKey(wrapped: Uint8Array, recipient: UserKeyPair): GroupKey {
  requireKey(recipient.publicKey);
  requireKey(recipient.secretKey);
  const sodium = getSodium();
  const version = wrapped[0];
  if (version === undefined) throw new MalformedEnvelopeError();
  if (version !== WRAP_VERSION) throw new UnknownVersionError();
  if (wrapped.length !== WRAPPED_BYTES) throw new MalformedEnvelopeError();
  let opened: Uint8Array;
  try {
    opened = sodium.crypto_box_seal_open(
      wrapped.subarray(1),
      recipient.publicKey,
      recipient.secretKey,
    );
  } catch {
    throw new DecryptionError();
  }
  if (opened.length !== KEY_BYTES) {
    sodium.memzero(opened);
    throw new DecryptionError();
  }
  return groupKeyFromBytes(opened);
}
