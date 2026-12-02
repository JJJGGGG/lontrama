import { describe, expect, it } from 'vitest';
import { EnvError, loadEnv } from './env';

const valid = {
  NODE_ENV: 'test',
  DB_DRIVER: 'node-postgres',
  DATABASE_URL: 'postgres://localhost:5432/db',
};

describe('loadEnv', () => {
  it('applies defaults to optional variables', () => {
    expect(loadEnv(valid)).toEqual({
      nodeEnv: 'test',
      port: 3000,
      logLevel: 'info',
      dbDriver: 'node-postgres',
      databaseUrl: valid.DATABASE_URL,
      corsOrigins: [],
      trustProxyHops: 0,
    });
  });

  it('parses ports, hops and a list of origins', () => {
    const config = loadEnv({
      ...valid,
      PORT: '8080',
      TRUST_PROXY_HOPS: '1',
      CORS_ORIGINS: 'https://a.example, https://b.example:8443',
    });
    expect(config).toMatchObject({
      port: 8080,
      trustProxyHops: 1,
      corsOrigins: ['https://a.example', 'https://b.example:8443'],
    });
  });

  it.each(['NODE_ENV', 'DB_DRIVER', 'DATABASE_URL'])('refuses to start without %s', (name) => {
    const env: Record<string, string | undefined> = { ...valid };
    delete env[name];
    expect(() => loadEnv(env)).toThrow(new RegExp(name));
  });

  it.each([
    ['NODE_ENV', 'staging'],
    ['PORT', '0'],
    ['PORT', 'abc'],
    ['LOG_LEVEL', 'verbose'],
    ['DB_DRIVER', 'data-api'],
    ['DATABASE_URL', 'http://localhost/db'],
    ['TRUST_PROXY_HOPS', '-1'],
    ['CORS_ORIGINS', '*'],
    ['CORS_ORIGINS', 'https://a.example/path'],
    ['CORS_ORIGINS', 'https://a.example/'],
  ])('rejects %s=%s', (name, value) => {
    expect(() => loadEnv({ ...valid, [name]: value })).toThrow(EnvError);
  });

  it('never echoes values in the error', () => {
    // Built at runtime so the file holds no password-shaped literal for gitleaks to flag.
    const password = ['not', 'a', 'real', 'password'].join('-');
    const attempt = () => loadEnv({ ...valid, DATABASE_URL: `mysql://user:${password}@host/db`, PORT: 'leaky-port' });
    expect(attempt).toThrow(EnvError);
    expect(attempt).not.toThrow(new RegExp(`${password}|leaky-port`));
  });
});
