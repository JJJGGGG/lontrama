import type { Messages } from './es';

// English UI copy. Typed as `Messages`, so a missing or extra key fails tsc.

export const en: Messages = {
  home: {
    title: 'Lontrama',
  },
  health: {
    title: 'Server status',
    checking: 'Checking…',
    ok: 'Connected',
    version: 'Server version',
    retry: 'Retry',
    problem: {
      network: 'Could not reach the server.',
      server: 'The server answered with an error.',
      contract: 'The server answered something unexpected.',
    },
  },
  selfCheck: {
    title: 'Encryption self-check',
    running: 'Checking…',
    ok: 'ok',
    failed: 'Error',
  },
  config: {
    title: 'Incorrect configuration',
    hint: 'Check EXPO_PUBLIC_API_URL in the root .env file and restart Metro.',
  },
};
