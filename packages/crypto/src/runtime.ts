import { CryptoNotReadyError } from './errors';
import { loadSodium } from './sodium';
import type { SodiumBackend } from './sodium-types';

let backend: SodiumBackend | undefined;

export async function ready(): Promise<void> {
  backend = await loadSodium();
}

export function getSodium(): SodiumBackend {
  if (!backend) throw new CryptoNotReadyError();
  return backend;
}
