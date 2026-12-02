import { healthResponseSchema } from '@lontrama/contracts';
import { ApiContractError, ApiNetworkError, ApiResponseError, type ApiClient } from '@/api';
import { HealthUnavailableError, type HealthProblem, type HealthStatus } from './model';

export interface HealthRepository {
  get(): Promise<HealthStatus>;
}

function problemOf(error: unknown): HealthProblem | undefined {
  if (error instanceof ApiNetworkError) return 'network';
  if (error instanceof ApiResponseError) return 'server';
  if (error instanceof ApiContractError) return 'contract';
  return undefined;
}

export function createHealthRepository(client: ApiClient): HealthRepository {
  return {
    async get() {
      try {
        return await client.get('/health', healthResponseSchema);
      } catch (error) {
        const problem = problemOf(error);
        throw problem ? new HealthUnavailableError(problem) : error;
      }
    },
  };
}
