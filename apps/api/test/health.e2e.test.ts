import { healthResponseSchema } from '@lontrama/contracts';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pkg from '../package.json';
import { createTestApp, type TestApp } from './helpers/create-test-app';

describe('GET /health', () => {
  let testApp: TestApp;
  beforeAll(async () => {
    testApp = await createTestApp();
  });
  afterAll(() => testApp.app.close());

  it('answers with the contract and the package version, without asking the database', async () => {
    testApp.database.reachable = false;
    const response = await request(testApp.app.getHttpServer()).get('/health').expect(200);
    expect(healthResponseSchema.parse(response.body)).toEqual({ status: 'ok', version: pkg.version });
  });

  it('answers /health/ready when the database is reachable', async () => {
    testApp.database.reachable = true;
    const response = await request(testApp.app.getHttpServer()).get('/health/ready').expect(200);
    expect(healthResponseSchema.parse(response.body).status).toBe('ok');
  });

  it('answers /health/ready with 503 when the database is not reachable', async () => {
    testApp.database.reachable = false;
    await request(testApp.app.getHttpServer()).get('/health/ready').expect(503);
  });
});
