import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import base from '../eslint.config.base.mjs';

export default defineConfig(
  ...base,
  // The base rules cover TypeScript only.
  {
    files: ['scripts/**/*.mjs'],
    extends: [js.configs.recommended],
    languageOptions: { globals: { process: 'readonly', console: 'readonly' } },
  },
  { ignores: ['cdk.out/**', 'eslint.config.mjs'] },
);
