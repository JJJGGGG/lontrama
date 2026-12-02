import { z } from 'zod';

// Body of every error response (4xx and 5xx). `message` is a fixed text for the status, never the
// server's own error text; `requestId` is what a user quotes so support can find the log lines.
// Unknown keys are stripped, not rejected, like every response schema (.claude/rules/contracts.md).
export const errorResponseSchema = z.object({
  statusCode: z.number().int().min(400).max(599),
  message: z.string().min(1),
  requestId: z.string().min(1),
});

export type ErrorResponse = z.infer<typeof errorResponseSchema>;
