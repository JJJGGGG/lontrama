import { createFakeHealthRepository } from './repository.fake';
import { createHealthService } from './service';

describe('createHealthService', () => {
  it('returns what the repository reports', async () => {
    const service = createHealthService(createFakeHealthRepository({ status: { status: 'ok', version: '1.0.0' } }));
    await expect(service.check()).resolves.toEqual({ status: 'ok', version: '1.0.0' });
  });

  it('lets repository errors through', async () => {
    const service = createHealthService(createFakeHealthRepository({ error: new Error('down') }));
    await expect(service.check()).rejects.toThrow('down');
  });
});
