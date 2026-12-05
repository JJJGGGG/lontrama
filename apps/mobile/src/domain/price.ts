/** The optional price tag of an idea or plan: free, cheap ($) or mid-range ($$). */
export const prices = ['free', 'low', 'medium'] as const;

export type Price = (typeof prices)[number];
