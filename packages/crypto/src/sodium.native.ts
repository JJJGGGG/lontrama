// React Native backend. Metro picks this file instead of sodium.ts. It is
// linted and type-checked, but not run by this package's Jest tests, which
// load sodium.ts; it runs on a device (apps/mobile).
import libsodium from 'react-native-libsodium';
import type { SodiumBackend } from './sodium-types';

export async function loadSodium(): Promise<SodiumBackend> {
  await libsodium.ready;
  return libsodium;
}
