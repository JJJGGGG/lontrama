import { healthResponseSchema } from '@lontrama/contracts';
import type { ApiClient } from '@/api';
import { createHealthRepository } from './repository';

describe('createHealthRepository', () => {
  it('gets /health with the contract schema', async () => {
    const get = jest.fn().mockResolvedValue({ status: 'ok', version: '1.0.0' });
    const repository = createHealthRepository({ get } as unknown as ApiClient);
    await expect(repository.get()).resolves.toEqual({ status: 'ok', version: '1.0.0' });
    expect(get).toHaveBeenCalledWith('/health', healthResponseSchema);
  });
});
