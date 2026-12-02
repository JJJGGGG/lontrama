import { KEY_BYTES } from './constants';
import { InvalidKeyError } from './errors';
import { getSodium } from './runtime';

declare const brand: unique symbol;
type Branded<Name extends string> = Uint8Array & { readonly [brand]: Name };

export type PublicKey = Branded<'PublicKey'>;
export type SecretKey = Branded<'SecretKey'>;
export type GroupKey = Branded<'GroupKey'>;
export interface UserKeyPair {
  publicKey: PublicKey;
  secretKey: SecretKey;
}

// Called on every key an API function receives: a cast can't prove the length.
export function requireKey(bytes: Uint8Array): void {
  if (!(bytes instanceof Uint8Array) || bytes.length !== KEY_BYTES) throw new InvalidKeyError();
}

export function publicKeyFromBytes(bytes: Uint8Array): PublicKey {
  requireKey(bytes);
  return bytes as PublicKey;
}

export function secretKeyFromBytes(bytes: Uint8Array): SecretKey {
  requireKey(bytes);
  return bytes as SecretKey;
}

export function groupKeyFromBytes(bytes: Uint8Array): GroupKey {
  requireKey(bytes);
  return bytes as GroupKey;
}

export function generateUserKeyPair(): UserKeyPair {
  const pair = getSodium().crypto_box_keypair();
  return { publicKey: pair.publicKey as PublicKey, secretKey: pair.privateKey as SecretKey };
}

export function generateGroupKey(): GroupKey {
  return getSodium().randombytes_buf(KEY_BYTES) as GroupKey;
}

// Zeroes a buffer the caller owns. Needs ready().
export function wipe(buffer: Uint8Array): void {
  getSodium().memzero(buffer);
}
