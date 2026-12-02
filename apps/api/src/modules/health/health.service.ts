import type { HealthResponse } from '@lontrama/contracts';
import { Inject, Injectable } from '@nestjs/common';
import { healthOk } from './health.model';
import type { HealthRepository } from './health.repository';
import { APP_VERSION, HEALTH_REPOSITORY } from './health.tokens';

@Injectable()
export class HealthService {
  constructor(
    @Inject(HEALTH_REPOSITORY) private readonly repository: HealthRepository,
    @Inject(APP_VERSION) private readonly version: string,
  ) {}

  status(): HealthResponse {
    return healthOk(this.version);
  }

  // The error is dropped on purpose: a driver error can carry connection details.
  async isDatabaseReachable(): Promise<boolean> {
    try {
      await this.repository.ping();
      return true;
    } catch {
      return false;
    }
  }
}
