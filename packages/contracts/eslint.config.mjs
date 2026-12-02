// Contracts are pure TypeScript: zod and relative imports only, no Node or
// browser globals. See .claude/rules/contracts.md.
import { defineConfig } from 'eslint/config';
import base from '../../eslint.config.base.mjs';

export default defineConfig(
  ...base,
  {
    files: ['**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^(?!\\.{1,2}/|zod$)',
              message: 'packages/contracts may import only zod and relative paths.',
            },
          ],
        },
      ],
    },
  },
  { ignores: ['jest.config.js', 'eslint.config.mjs'] },
);
