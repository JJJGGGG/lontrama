// The only workspace allowed to import libsodium, so the base ban is off here.
import { defineConfig } from 'eslint/config';
import base from '../../eslint.config.base.mjs';

export default defineConfig(
  ...base,
  { files: ['**/*.ts'], rules: { 'no-restricted-imports': 'off', 'no-restricted-syntax': 'off' } },
  { ignores: ['jest.config.js', 'eslint.config.mjs'] },
);
