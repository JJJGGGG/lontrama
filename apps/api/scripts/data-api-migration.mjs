// Applies drizzle's migrations to Aurora through the RDS Data API, from the deployer's machine.
import { ExecuteStatementCommand } from '@aws-sdk/client-rds-data';
import { drizzle } from 'drizzle-orm/aws-data-api/pg';
import { migrate } from 'drizzle-orm/aws-data-api/pg/migrator';
import { fileURLToPath } from 'node:url';
// Node runs the TypeScript file directly, by stripping its types.
import { retryWhileResuming } from '../src/db/data-api-retry.ts';

const migrationsFolder = fileURLToPath(new URL('../drizzle', import.meta.url));

// Longer than the app's: nobody is waiting on a request, and a cluster paused for long takes over 30 s.
export const WAKE_DEADLINE_MS = 60_000;

// AWS_PROFILE is required so the migrations never run with whatever credentials happen to be default.
export function migrationTarget(env) {
  const names = ['AWS_PROFILE', 'DB_RESOURCE_ARN', 'DB_SECRET_ARN', 'DB_NAME'];
  const missing = names.filter((name) => !env[name]);
  if (missing.length > 0) throw new Error(`Set ${missing.join(', ')} (docs/deploy.md).`);
  return { resourceArn: env.DB_RESOURCE_ARN, secretArn: env.DB_SECRET_ARN, database: env.DB_NAME };
}

// The migrator doesn't retry, and the db client's retry would give up too early here, so the
// cluster is woken before it starts.
export async function wake(client, target) {
  const select = new ExecuteStatementCommand({ ...target, sql: 'select 1' });
  await retryWhileResuming(() => client.send(select), WAKE_DEADLINE_MS);
}

export async function applyMigrations(client, target) {
  await wake(client, target);
  await migrate(drizzle(client, target), { migrationsFolder });
}
