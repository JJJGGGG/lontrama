import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['test/**/*.test.ts'],
    // Synthesizing a stack takes a few seconds on a cold CI runner.
    testTimeout: 60_000,
    hookTimeout: 60_000,
  },
});
