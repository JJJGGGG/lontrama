import type { HealthStatus } from './model';
import type { HealthRepository } from './repository';

/** In-memory repository for tests: answers with `status`, or rejects with `error`. */
export function createFakeHealthRepository(result: { status: HealthStatus } | { error: Error }): HealthRepository {
  return { get: () => ('error' in result ? Promise.reject(result.error) : Promise.resolve(result.status)) };
}
