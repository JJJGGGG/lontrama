import type { SelfCheckFixtures } from '@lontrama/crypto/self-check-fixtures';
import {
  fingerprintPasses,
  fixedEnvelopePasses,
  randomKeysPass,
  roundTripPasses,
  wrapPasses,
  type CryptoPort,
} from './checks';
import { errorClassOf, type CheckName, type SelfCheckResult } from './model';

export interface CryptoSelfCheckService {
  run(): Promise<SelfCheckResult>;
}

type Step = [CheckName, () => boolean | Promise<boolean>];

function stepsFor(crypto: CryptoPort, fixtures: SelfCheckFixtures): Step[] {
  return [
    ['ready', () => crypto.ready().then(() => true)],
    ['random-keys', () => randomKeysPass(crypto)],
    ['round-trip', () => roundTripPasses(crypto)],
    ['wrap', () => wrapPasses(crypto)],
    ['fingerprint', () => fingerprintPasses(crypto, fixtures.fingerprint)],
    ['fixed-envelope', () => fixedEnvelopePasses(crypto, fixtures.envelope)],
  ];
}

/** The error class of a failed step, or undefined if it passed. */
async function failureOf(passes: Step[1]): Promise<string | undefined> {
  try {
    return (await passes()) ? undefined : 'Mismatch';
  } catch (error) {
    return errorClassOf(error);
  }
}

export function createCryptoSelfCheckService(
  crypto: CryptoPort,
  fixtures: SelfCheckFixtures,
): CryptoSelfCheckService {
  return {
    async run() {
      // In order: every check needs ready(). Stopping at the first failure reports one cause.
      for (const [check, passes] of stepsFor(crypto, fixtures)) {
        const errorClass = await failureOf(passes);
        if (errorClass) return { ok: false, check, errorClass };
      }
      return { ok: true };
    },
  };
}
