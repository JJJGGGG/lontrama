// React Native backend. Metro picks this file instead of sodium.ts. It is
// excluded from lint, typecheck and tests until react-native-libsodium is added
// to apps/mobile (step 8), so it has not been compiled or run yet.
import libsodium from 'react-native-libsodium';
import type { SodiumBackend } from './sodium-types';

export async function loadSodium(): Promise<SodiumBackend> {
  await libsodium.ready;
  return libsodium;
}
