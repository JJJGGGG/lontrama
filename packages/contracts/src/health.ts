import { z } from 'zod';

// GET /health. Unknown keys are stripped, not rejected: a newer server may add
// fields that older installed clients don't know about.
export const healthResponseSchema = z.object({
  status: z.literal('ok'),
  version: z.string().min(1),
});

export type HealthResponse = z.infer<typeof healthResponseSchema>;
