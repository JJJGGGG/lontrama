import { type DynamicModule, Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { LoggerModule } from 'nestjs-pino';
import type { DestinationStream } from 'pino';
import { AllExceptionsFilter } from './common/all-exceptions.filter';
import { loggerParams } from './common/logging';
import { newRequestId, type RequestIdOptions } from './common/request-id';
import { RATE_LIMIT } from './common/throttle';
import { ConfigModule } from './config/config.module';
import type { AppConfig } from './config/env';
import { HealthModule } from './modules/health';

export interface AppOptions {
  // The platform's request id (lambda.ts passes API Gateway's).
  requestIdFrom?: RequestIdOptions['fromRequest'];
  newId?: RequestIdOptions['newId'];
  // Tests read the logs from here.
  logStream?: DestinationStream;
  // Tests add routes that fail on purpose.
  extraModules?: NonNullable<DynamicModule['imports']>;
}

@Module({})
export class AppModule {
  static register(config: AppConfig, options: AppOptions = {}): DynamicModule {
    const requestId = { newId: options.newId ?? newRequestId, fromRequest: options.requestIdFrom };
    return {
      module: AppModule,
      imports: [
        ConfigModule.forRoot(config),
        LoggerModule.forRoot(loggerParams(config, requestId, options.logStream)),
        ThrottlerModule.forRoot({ throttlers: [RATE_LIMIT] }),
        HealthModule,
        ...(options.extraModules ?? []),
      ],
      providers: [
        { provide: APP_GUARD, useClass: ThrottlerGuard },
        { provide: APP_FILTER, useClass: AllExceptionsFilter },
      ],
    };
  }
}
