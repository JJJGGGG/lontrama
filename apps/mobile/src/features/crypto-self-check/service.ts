import type { GroupKey } from '@lontrama/crypto';
import { errorClassOf, type SelfCheckResult } from './model';

/** The @lontrama/crypto functions the check uses, passed in so tests don't load libsodium. */
export interface CryptoPort {
  ready(): Promise<void>;
  generateGroupKey(): GroupKey;
  encrypt(key: GroupKey, plaintext: Uint8Array): Uint8Array;
  decrypt(key: GroupKey, envelope: Uint8Array): Uint8Array;
  wipe(buffer: Uint8Array): void;
}

export interface CryptoSelfCheckService {
  run(): Promise<SelfCheckResult>;
}

const PROBE = 'lontrama self-check';

function roundTrip(crypto: CryptoPort, key: GroupKey): SelfCheckResult {
  const envelope = crypto.encrypt(key, new TextEncoder().encode(PROBE));
  const text = new TextDecoder().decode(crypto.decrypt(key, envelope));
  return text === PROBE ? { ok: true } : { ok: false, errorClass: 'RoundTripMismatch' };
}

export function createCryptoSelfCheckService(crypto: CryptoPort): CryptoSelfCheckService {
  return {
    async run() {
      try {
        await crypto.ready();
        const key = crypto.generateGroupKey();
        try {
          return roundTrip(crypto, key);
        } finally {
          crypto.wipe(key);
        }
      } catch (error) {
        return { ok: false, errorClass: errorClassOf(error) };
      }
    },
  };
}
