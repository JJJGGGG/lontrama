import type { Messages } from './es';

// English UI copy. Typed as `Messages`, so a missing or extra key fails tsc.

export const en: Messages = {
  common: {
    back: 'Back',
  },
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
  category: {
    food: 'Food',
    outdoors: 'Outdoors',
    culture: 'Culture',
  },
  price: {
    free: { short: 'Free', spoken: 'Free' },
    low: { short: '$', spoken: 'Low price' },
    medium: { short: '$$', spoken: 'Medium price' },
  },
  wallCard: {
    idea: 'Idea',
    plan: 'Plan',
    when: 'When',
    where: 'Where',
    participants: 'Going',
  },
  config: {
    title: 'Incorrect configuration',
    hint: 'Check EXPO_PUBLIC_API_URL in the root .env file and restart Metro.',
  },
};
