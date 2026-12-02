// Every TanStack Query key of the app. A mutation invalidates the keys it changes.
export const queryKeys = {
  health: ['health'] as const,
  cryptoSelfCheck: ['crypto-self-check'] as const,
};
