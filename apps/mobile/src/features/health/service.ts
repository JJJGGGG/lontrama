import type { HealthStatus } from './model';
import type { HealthRepository } from './repository';

export interface HealthService {
  check(): Promise<HealthStatus>;
}

export function createHealthService(repository: HealthRepository): HealthService {
  return { check: () => repository.get() };
}
