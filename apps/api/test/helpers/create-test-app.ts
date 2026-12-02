import { Writable } from 'node:stream';
import type { DynamicModule } from '@nestjs/common';
import { Controller, Get, Module } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import pg from 'pg';
import { vi } from 'vitest';
import type { AppOptions } from '../../src/app.module';
import type { FakeHealthRepository } from '../../src/modules/health/health.repository.fake';

export const ERROR_MARKER = 'marker-must-not-be-logged';

// Routes that fail on purpose, to prove what an error leaks.
@Controller('boom')
class BoomController {
  @Get()
  plain(): never {
    throw new Error(`plain error with ${ERROR_MARKER}`);
  }

  @Get('pg')
  database(): never {
    const error = new pg.DatabaseError(`duplicate key value, ${ERROR_MARKER}`, 0, 'error');
    error.detail = `Key (email)=(${ERROR_MARKER}) already exists.`;
    throw error;
  }
}

@Module({ controllers: [BoomController] })
class BoomModule {}

const baseEnv = { NODE_ENV: 'test', DB_DRIVER: 'node-postgres', DATABASE_URL: 'postgres://localhost:1/none' };

export interface TestApp {
  app: NestExpressApplication;
  database: FakeHealthRepository;
  // Every log line written so far, parsed.
  logs: () => Record<string, unknown>[];
  rawLogs: () => string;
}

// nestjs-pino keeps one process-wide root logger, built from the first app's options. A fresh
// module graph per app gives each test its own logger, stream and request id source.
async function freshModules() {
  vi.resetModules();
  const [testing, app, appModule, env, fake, tokens] = await Promise.all([
    import('@nestjs/testing'),
    import('../../src/app'),
    import('../../src/app.module'),
    import('../../src/config/env'),
    import('../../src/modules/health/health.repository.fake'),
    import('../../src/modules/health/health.tokens'),
  ]);
  return { Test: testing.Test, ...app, ...appModule, ...env, ...fake, ...tokens };
}

export async function createTestApp(
  settings: Record<string, string> = {},
  options: Omit<AppOptions, 'logStream'> = {},
): Promise<TestApp> {
  const lines: string[] = [];
  const logStream = new Writable({
    write(chunk: Buffer, _encoding, done) {
      lines.push(...chunk.toString().split('\n').filter(Boolean));
      done();
    },
  });
  const { Test, configureApp, AppModule, loadEnv, FakeHealthRepository, HEALTH_REPOSITORY } = await freshModules();
  const config = loadEnv({ ...baseEnv, ...settings });
  const database = new FakeHealthRepository();
  const extraModules: NonNullable<DynamicModule['imports']> = [BoomModule, ...(options.extraModules ?? [])];
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule.register(config, { ...options, logStream, extraModules })],
  })
    .overrideProvider(HEALTH_REPOSITORY)
    .useValue(database)
    .compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>({ bufferLogs: true });
  configureApp(app, config);
  await app.init();
  return {
    app,
    database,
    logs: () => lines.map((line) => JSON.parse(line) as Record<string, unknown>),
    rawLogs: () => lines.join('\n'),
  };
}
