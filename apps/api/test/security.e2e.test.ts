import { errorResponseSchema } from '@lontrama/contracts';
import request from 'supertest';
import { afterEach, describe, expect, it } from 'vitest';
import { createTestApp, ERROR_MARKER, type TestApp } from './helpers/create-test-app';

const LIMIT = 60;
let current: TestApp | undefined;

async function start(...args: Parameters<typeof createTestApp>): Promise<TestApp> {
  current = await createTestApp(...args);
  return current;
}

afterEach(async () => {
  await current?.app.close();
  current = undefined;
});

describe('helmet', () => {
  it('sets security headers and hides the framework', async () => {
    const { app } = await start();
    const response = await request(app.getHttpServer()).get('/health').expect(200);
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['x-powered-by']).toBeUndefined();
  });
});

describe('CORS', () => {
  it('is closed when no origin is listed', async () => {
    const { app } = await start();
    const response = await request(app.getHttpServer()).get('/health').set('Origin', 'https://a.example');
    expect(response.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('allows only the listed origins', async () => {
    const { app } = await start({ CORS_ORIGINS: 'https://a.example' });
    const allowed = await request(app.getHttpServer()).get('/health').set('Origin', 'https://a.example');
    const other = await request(app.getHttpServer()).get('/health').set('Origin', 'https://b.example');
    expect(allowed.headers['access-control-allow-origin']).toBe('https://a.example');
    expect(other.headers['access-control-allow-origin']).toBeUndefined();
  });
});

function hit(app: TestApp['app'], forwardedFor: string) {
  return request(app.getHttpServer()).get('/health/ready').set('X-Forwarded-For', forwardedFor);
}

describe('rate limiting', () => {
  it('does not limit liveness, which probes may call from one IP', async () => {
    const { app } = await start();
    for (let i = 0; i < LIMIT + 5; i += 1) await request(app.getHttpServer()).get('/health').expect(200);
  });

  it('limits per client and ignores a spoofed X-Forwarded-For when no proxy is trusted', async () => {
    const { app } = await start();
    for (let i = 0; i < LIMIT; i += 1) await hit(app, `10.0.0.${i}`).expect(200);
    const blocked = await hit(app, '10.9.9.9').expect(429);
    expect(errorResponseSchema.parse(blocked.body)).toMatchObject({ statusCode: 429, message: 'Too Many Requests' });
  });

  it('with one trusted proxy, keys on the address the proxy saw and ignores entries before it', async () => {
    const { app } = await start({ TRUST_PROXY_HOPS: '1' });
    for (let i = 0; i < LIMIT; i += 1) await hit(app, `10.0.0.${i}, 203.0.113.7`).expect(200);
    await hit(app, '10.9.9.9, 203.0.113.7').expect(429);
    await hit(app, '10.9.9.9, 203.0.113.8').expect(200);
  });
});

describe('request id', () => {
  it('puts a generated id in the header and ignores one sent by the client', async () => {
    const { app } = await start();
    const response = await request(app.getHttpServer()).get('/health').set('X-Request-Id', 'forged');
    expect(response.headers['x-request-id']).toBeTruthy();
    expect(response.headers['x-request-id']).not.toBe('forged');
  });

  it('uses the platform id when one is given, in the header and in every log line of the request', async () => {
    const { app, logs } = await start({}, { requestIdFrom: () => 'platform-id' });
    const response = await request(app.getHttpServer()).get('/health');
    expect(response.headers['x-request-id']).toBe('platform-id');
    const requestLines = logs().filter((line) => (line.req as { id?: string } | undefined)?.id);
    expect(requestLines.length).toBeGreaterThan(0);
    expect(requestLines.every((line) => (line.req as { id: string }).id === 'platform-id')).toBe(true);
  });
});

describe('errors', () => {
  it.each(['/boom', '/boom/pg'])('answers %s with the generic body and the request id, and logs type and status only', async (path) => {
    const { app, logs, rawLogs } = await start();
    const response = await request(app.getHttpServer()).get(path).expect(500);
    const body = errorResponseSchema.parse(response.body);
    expect(body).toEqual({ statusCode: 500, message: 'Internal Server Error', requestId: response.headers['x-request-id'] });
    expect(JSON.stringify(response.body)).not.toContain(ERROR_MARKER);
    expect(rawLogs()).not.toContain(ERROR_MARKER);
    const failure = logs().find((line) => line.msg === 'Request failed');
    expect(failure).toMatchObject({ status: 500, req: { id: body.requestId } });
  });

  it('logs the class name of a database error', async () => {
    const { app, logs } = await start();
    await request(app.getHttpServer()).get('/boom/pg').expect(500);
    expect(logs().find((line) => line.msg === 'Request failed')).toMatchObject({ type: 'DatabaseError' });
  });

  it('answers a malformed JSON body with 400, not 500', async () => {
    const { app } = await start();
    const response = await request(app.getHttpServer())
      .post('/health')
      .set('Content-Type', 'application/json')
      .send('{"broken":');
    expect(response.status).toBe(400);
    expect(errorResponseSchema.parse(response.body).statusCode).toBe(400);
  });
});

describe('logging', () => {
  it('never logs headers, query strings or bodies', async () => {
    const { app, logs, rawLogs } = await start();
    await request(app.getHttpServer())
      .post('/health?token=QUERY-MARKER')
      .set('Authorization', 'Bearer AUTH-MARKER')
      .set('Cookie', 'sid=COOKIE-MARKER')
      .send({ secret: 'BODY-MARKER' });
    for (const marker of ['QUERY-MARKER', 'AUTH-MARKER', 'COOKIE-MARKER', 'BODY-MARKER']) {
      expect(rawLogs()).not.toContain(marker);
    }
    expect(logs().find((line) => (line.req as { path?: string } | undefined)?.path === '/health')).toMatchObject({
      req: { method: 'POST', path: '/health' },
      res: { statusCode: 404 },
    });
  });
});
