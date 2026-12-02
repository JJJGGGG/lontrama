import type { HealthResponse } from '@lontrama/contracts';

export function healthOk(version: string): HealthResponse {
  return { status: 'ok', version };
}
