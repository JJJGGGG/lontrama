// Node and Jest backend. One of the two files that import libsodium; the other
// is sodium.native.ts.
import libsodium from 'libsodium-wrappers-sumo';
import type { SodiumBackend } from './sodium-types';

export async function loadSodium(): Promise<SodiumBackend> {
  await libsodium.ready;
  return libsodium;
}
