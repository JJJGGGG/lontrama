import { healthResponseSchema } from '@lontrama/contracts';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module';
import { loadEnv } from '../src/config/env';
import { FakeHealthRepository } from '../src/modules/health/health.repository.fake';
import { HEALTH_REPOSITORY } from '../src/modules/health/health.tokens';
import pkg from '../package.json';

const config = loadEnv({ NODE_ENV: 'test', DB_DRIVER: 'node-postgres', DATABASE_URL: 'postgres://localhost:1/none' });

describe('GET /health', () => {
  const database = new FakeHealthRepository();
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule.register(config)] })
      .overrideProvider(HEALTH_REPOSITORY)
      .useValue(database)
      .compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(() => app.close());

  it('answers with the contract and the package version, without asking the database', async () => {
    database.reachable = false;
    const response = await request(app.getHttpServer()).get('/health').expect(200);
    expect(healthResponseSchema.parse(response.body)).toEqual({ status: 'ok', version: pkg.version });
  });

  it('answers /health/ready when the database is reachable', async () => {
    database.reachable = true;
    const response = await request(app.getHttpServer()).get('/health/ready').expect(200);
    expect(healthResponseSchema.parse(response.body).status).toBe('ok');
  });

  it('answers /health/ready with 503 when the database is not reachable', async () => {
    database.reachable = false;
    await request(app.getHttpServer()).get('/health/ready').expect(503);
  });
});
