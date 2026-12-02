import type { HealthResponse } from '@lontrama/contracts';
import { Controller, Get, Inject, ServiceUnavailableException } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { HealthService } from './health.service';

@Controller('health')
export class HealthController {
  constructor(@Inject(HealthService) private readonly service: HealthService) {}

  // Liveness: never touches the database, so it can't wake a paused Aurora cluster, and it is not
  // rate limited, so probes that share one IP are not answered with 429.
  @SkipThrottle()
  @Get()
  liveness(): HealthResponse {
    return this.service.status();
  }

  // Readiness: asks the database. Nothing automatic (monitors, load balancers) may call it.
  @Get('ready')
  async readiness(): Promise<HealthResponse> {
    if (!(await this.service.isDatabaseReachable())) throw new ServiceUnavailableException();
    return this.service.status();
  }
}
