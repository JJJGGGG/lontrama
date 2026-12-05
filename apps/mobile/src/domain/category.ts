/** What kind of date an idea or plan is. Price is separate (price.ts). */
export const categories = ['food', 'outdoors', 'culture'] as const;

export type Category = (typeof categories)[number];
