// Shared ESLint base. Each workspace's eslint.config.mjs spreads it and adds its own rules.
import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

const sourceFiles = ['**/*.{ts,tsx}'];
const testFiles = ['**/*.test.{ts,tsx}', '**/*.spec.ts'];

// Exported so a workspace that sets its own no-restricted-imports can repeat the ban.
export const libsodiumBan = {
  group: ['libsodium*', 'react-native-libsodium'],
  message: 'Only packages/crypto may import libsodium; call @lontrama/crypto instead.',
};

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

  // Only packages/crypto imports libsodium (.claude/rules/security.md). Its own
  // config turns this off. A workspace that sets its own no-restricted-imports
  // or no-restricted-syntax replaces these entries and must repeat the ban.
  {
    files: sourceFiles,
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [libsodiumBan],
        },
      ],
      // no-restricted-imports does not see dynamic import().
      'no-restricted-syntax': [
        'error',
        {
          selector: 'ImportExpression[source.value=/libsodium/]',
          message: 'Only packages/crypto may import libsodium; call @lontrama/crypto instead.',
        },
      ],
    },
  },

  // Long describe blocks are fine
  {
    files: testFiles,
    rules: { 'max-lines-per-function': 'off' },
  },
);
