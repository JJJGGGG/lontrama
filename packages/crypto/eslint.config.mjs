// The only workspace allowed to import libsodium, so the base ban is off here.
// sodium.native.ts is not linted until react-native-libsodium is added to the
// app (step 8).
import { defineConfig } from 'eslint/config';
import base from '../../eslint.config.base.mjs';

export default defineConfig(
  ...base,
  { files: ['**/*.ts'], rules: { 'no-restricted-imports': 'off', 'no-restricted-syntax': 'off' } },
  { ignores: ['jest.config.js', 'eslint.config.mjs', 'src/sodium.native.ts'] },
);
