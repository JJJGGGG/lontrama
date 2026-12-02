// Node and Jest backend. The device backend is sodium.native.ts; apart from these two, only tests
// and the test fake import libsodium.
import libsodium from 'libsodium-wrappers-sumo';
import type { SodiumBackend } from './sodium-types';

export async function loadSodium(): Promise<SodiumBackend> {
  await libsodium.ready;
  return libsodium;
}
