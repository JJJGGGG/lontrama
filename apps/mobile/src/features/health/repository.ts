import { healthResponseSchema } from '@lontrama/contracts';
import type { ApiClient } from '@/api';
import type { HealthStatus } from './model';

export interface HealthRepository {
  get(): Promise<HealthStatus>;
}

export function createHealthRepository(client: ApiClient): HealthRepository {
  return { get: () => client.get('/health', healthResponseSchema) };
}
