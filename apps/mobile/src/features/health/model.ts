import type { HealthResponse } from '@lontrama/contracts';

/** What GET /health reports. The shape is the contract's; the app adds nothing to it. */
export type HealthStatus = HealthResponse;

export type HealthProblem = 'network' | 'server' | 'contract';

/** Why the health check failed, in terms the UI can explain; carries no server text. */
export class HealthUnavailableError extends Error {
  override name = 'HealthUnavailableError';
  constructor(readonly problem: HealthProblem) {
    super(`Health check failed: ${problem}`);
  }
}
