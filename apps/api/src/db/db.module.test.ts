import { Test } from '@nestjs/testing';
import { Pool } from 'pg';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ConfigModule } from '../config/config.module';
import { loadEnv } from '../config/env';
import { DB, DbModule } from '.';

const config = loadEnv({
  NODE_ENV: 'test',
  DB_DRIVER: 'node-postgres',
  DATABASE_URL: 'postgres://localhost:1/none',
});

describe('DbModule', () => {
  afterEach(() => vi.restoreAllMocks());

  it('provides the db and closes the pool when the app shuts down', async () => {
    const end = vi.spyOn(Pool.prototype, 'end');
    const moduleRef = await Test.createTestingModule({ imports: [ConfigModule.forRoot(config), DbModule] }).compile();

    expect(moduleRef.get(DB, { strict: false })).toBeDefined();
    await moduleRef.close();

    expect(end).toHaveBeenCalledTimes(1);
  });
});
