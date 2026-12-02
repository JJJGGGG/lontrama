import { RDSDataClient } from '@aws-sdk/client-rds-data';
import { drizzle as drizzleDataApi } from 'drizzle-orm/aws-data-api/pg';
import { drizzle as drizzleNodePostgres } from 'drizzle-orm/node-postgres';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import { Pool } from 'pg';
import type { DataApiConfig, DbConfig } from '../config/env';
import { addResumeRetry } from './data-api-retry';
import * as schema from './schema';

// What both drivers share. The shape of a raw execute() result differs between them.
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

export interface DbClient {
  db: Db;
  close(): Promise<void>;
}

// The pool connects on the first query, so the app starts without a reachable database.
function createNodePostgres(databaseUrl: string, onError: (error: Error) => void): DbClient {
  const pool = new Pool({ connectionString: databaseUrl });
  // An idle client that loses its connection emits 'error'; unhandled, it would crash the process.
  pool.on('error', onError);
  return { db: drizzleNodePostgres(pool, { schema }), close: () => pool.end() };
}

// Over HTTPS, so there is no connection to open and Lambda needs no VPC access.
function createDataApi(config: DataApiConfig, rds: RDSDataClient): DbClient {
  const db = drizzleDataApi(addResumeRetry(rds), {
    schema,
    resourceArn: config.dbResourceArn,
    secretArn: config.dbSecretArn,
    database: config.dbName,
  });
  return { db, close: async () => rds.destroy() };
}

// The only file that picks the driver. Tests pass their own RDS Data client.
export function createDbClient(
  config: DbConfig,
  onError: (error: Error) => void,
  createRds: () => RDSDataClient = () => new RDSDataClient({}),
): DbClient {
  switch (config.dbDriver) {
    case 'node-postgres':
      return createNodePostgres(config.databaseUrl, onError);
    case 'data-api':
      return createDataApi(config, createRds());
  }
}
