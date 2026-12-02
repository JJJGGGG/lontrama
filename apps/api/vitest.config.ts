import { defineConfig } from 'vitest/config';

// Vitest, not Jest: Nest 12 ships ES modules only (.claude/rules/api-architecture.md).
// Legacy decorators come from experimentalDecorators in tsconfig.json.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'test/**/*.test.ts'],
  },
});
