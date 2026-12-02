import { healthResponseSchema } from '@lontrama/contracts';
import { ApiContractError, ApiNetworkError, ApiResponseError, type ApiClient } from '@/api';
import { HealthUnavailableError } from './model';
import { createHealthRepository } from './repository';

const clientThatRejects = (error: Error) => ({ get: jest.fn().mockRejectedValue(error) }) as unknown as ApiClient;

describe('createHealthRepository', () => {
  it('gets /health with the contract schema', async () => {
    const get = jest.fn().mockResolvedValue({ status: 'ok', version: '1.0.0' });
    const repository = createHealthRepository({ get } as unknown as ApiClient);
    await expect(repository.get()).resolves.toEqual({ status: 'ok', version: '1.0.0' });
    expect(get).toHaveBeenCalledWith('/health', healthResponseSchema);
  });

  it.each([
    ['network', new ApiNetworkError()],
    ['server', new ApiResponseError(503, undefined)],
    ['contract', new ApiContractError('/health')],
  ])('maps the %s failure to HealthUnavailableError', async (problem, error) => {
    const repository = createHealthRepository(clientThatRejects(error));
    await expect(repository.get()).rejects.toMatchObject({ name: 'HealthUnavailableError', problem });
    await expect(repository.get()).rejects.toBeInstanceOf(HealthUnavailableError);
  });

  it('lets an unexpected error through', async () => {
    const repository = createHealthRepository(clientThatRejects(new RangeError('bug')));
    await expect(repository.get()).rejects.toBeInstanceOf(RangeError);
  });
});
