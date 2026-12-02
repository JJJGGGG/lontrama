import { describe, expect, it } from 'vitest';
import { FakeHealthRepository } from './health.repository.fake';
import { HealthService } from './health.service';

function setup() {
  const repository = new FakeHealthRepository();
  return { repository, service: new HealthService(repository, '1.2.3') };
}

describe('HealthService', () => {
  it('reports ok with the version it was given', () => {
    expect(setup().service.status()).toEqual({ status: 'ok', version: '1.2.3' });
  });

  it('reports the database reachable when the repository answers', async () => {
    expect(await setup().service.isDatabaseReachable()).toBe(true);
  });

  it('reports the database unreachable when the repository fails', async () => {
    const { repository, service } = setup();
    repository.reachable = false;
    expect(await service.isDatabaseReachable()).toBe(false);
  });
});
