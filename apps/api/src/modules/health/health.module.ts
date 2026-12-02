import { Module } from '@nestjs/common';
import { APP_VERSION_VALUE } from '../../config/version';
import { DbModule } from '../../db';
import { HealthController } from './health.controller';
import { PostgresHealthRepository } from './health.repository';
import { HealthService } from './health.service';
import { APP_VERSION, HEALTH_REPOSITORY } from './health.tokens';

@Module({
  imports: [DbModule],
  controllers: [HealthController],
  providers: [
    HealthService,
    { provide: HEALTH_REPOSITORY, useClass: PostgresHealthRepository },
    { provide: APP_VERSION, useValue: APP_VERSION_VALUE },
  ],
})
export class HealthModule {}
