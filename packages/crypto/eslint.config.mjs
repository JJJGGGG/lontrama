// The workspace that imports libsodium (the import ban for other workspaces comes in the next commit).
// linted until react-native-libsodium is added to the app (step 8).
import { defineConfig } from 'eslint/config';
import base from '../../eslint.config.base.mjs';

export default defineConfig(...base, {
  ignores: ['jest.config.js', 'eslint.config.mjs', 'src/sodium.native.ts'],
});
