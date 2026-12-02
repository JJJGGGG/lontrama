import type { HealthResponse } from '@lontrama/contracts';

/** What GET /health reports. The shape is the contract's; the app adds nothing to it. */
export type HealthStatus = HealthResponse;
