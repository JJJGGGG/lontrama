// Shared ESLint base. Each workspace's eslint.config.mjs spreads it and adds its own rules.
import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

const sourceFiles = ['**/*.{ts,tsx}'];
const testFiles = ['**/*.test.{ts,tsx}', '**/*.spec.ts'];

export default defineConfig(
  {
    files: sourceFiles,
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
  },

  // Size and complexity for logic (same limits as Zeogloo)
  {
    files: sourceFiles,
    rules: {
      complexity: ['error', 8],
      'max-depth': ['error', 3],
      'max-params': ['error', 4],
      'max-lines-per-function': ['error', { max: 40, skipBlankLines: true, skipComments: true }],
    },
  },

  // Long describe blocks are fine
  {
    files: testFiles,
    rules: { 'max-lines-per-function': 'off' },
  },
);
