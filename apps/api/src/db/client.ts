import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import type { AppConfig } from '../config/env';
import * as schema from './schema';

export type Db = NodePgDatabase<typeof schema>;

export interface DbClient {
  db: Db;
  close(): Promise<void>;
}

type DbConfig = Pick<AppConfig, 'dbDriver' | 'databaseUrl'>;

// The pool connects on the first query, so the app starts without a reachable database.
function createNodePostgres(databaseUrl: string, onError: (error: Error) => void): DbClient {
  const pool = new Pool({ connectionString: databaseUrl });
  // An idle client that loses its connection emits 'error'; unhandled, it would crash the process.
  pool.on('error', onError);
  return { db: drizzle(pool, { schema }), close: () => pool.end() };
}

// The only file that picks the driver. The RDS Data API driver joins the switch with the AWS deployment.
export function createDbClient(config: DbConfig, onError: (error: Error) => void): DbClient {
  switch (config.dbDriver) {
    case 'node-postgres':
      return createNodePostgres(config.databaseUrl, onError);
  }
}
