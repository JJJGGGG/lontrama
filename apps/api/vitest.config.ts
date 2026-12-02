import { defineConfig } from 'vitest/config';

// Vitest, not Jest: Nest 12 ships ES modules only (.claude/rules/api-architecture.md).
// Legacy decorators come from experimentalDecorators in tsconfig.json.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'test/**/*.test.ts'],
    // nestjs-pino keeps one process-wide root logger. Inlined, it is reloaded with the rest of the
    // module graph (vi.resetModules in test/helpers), so each test app gets its own logger.
    server: { deps: { inline: ['nestjs-pino'] } },
  },
});
