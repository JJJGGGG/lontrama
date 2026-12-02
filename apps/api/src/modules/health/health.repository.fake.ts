import type { HealthRepository } from './health.repository';

export class FakeHealthRepository implements HealthRepository {
  reachable = true;

  async ping(): Promise<void> {
    if (!this.reachable) throw new Error('database unreachable');
  }
}
