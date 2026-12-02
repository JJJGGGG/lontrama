import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { type ExecuteStatementCommand, RDSDataClient } from '@aws-sdk/client-rds-data';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { applyMigrations, migrationTarget, wake, WAKE_DEADLINE_MS } from '../scripts/data-api-migration.mjs';

const target = { resourceArn: 'arn:cluster', secretArn: 'arn:secret', database: 'app' };
const resuming = () => Object.assign(new Error('paused'), { name: 'DatabaseResumingException' });

// Nothing leaves the test: send is replaced.
function mockedClient() {
  const client = new RDSDataClient({ region: 'us-east-1' });
  const send = vi.spyOn(client, 'send').mockResolvedValue({ records: [], columnMetadata: [], transactionId: 't' } as never);
  const statements = () => send.mock.calls.map((call) => (call[0] as ExecuteStatementCommand).input.sql);
  return { client, send, statements };
}

describe('migrationTarget', () => {
  const env = { AWS_PROFILE: 'p', DB_RESOURCE_ARN: 'arn:cluster', DB_SECRET_ARN: 'arn:secret', DB_NAME: 'app' };

  it('reads the cluster, secret and database', () => {
    expect(migrationTarget(env)).toEqual(target);
  });

  it('refuses to run without a named profile', () => {
    expect(() => migrationTarget({ ...env, AWS_PROFILE: undefined })).toThrow('AWS_PROFILE');
  });

  it('makes the script stop before calling AWS, naming what is missing', () => {
    const script = fileURLToPath(new URL('../scripts/migrate-data-api.mjs', import.meta.url));
    const run = spawnSync(process.execPath, [script], { env: {}, encoding: 'utf8' });
    expect(run.status).not.toBe(0);
    expect(run.stderr).toContain('AWS_PROFILE, DB_RESOURCE_ARN, DB_SECRET_ARN, DB_NAME');
  });
});

describe('wake', () => {
  afterEach(() => vi.useRealTimers());

  it('keeps trying for a minute while the cluster resumes', async () => {
    vi.useFakeTimers();
    const { client, send } = mockedClient();
    send.mockRejectedValue(resuming());
    const startedAt = Date.now();

    const result = expect(wake(client, target)).rejects.toMatchObject({ name: 'DatabaseResumingException' });
    await vi.runAllTimersAsync();
    await result;

    expect(Date.now() - startedAt).toBe(WAKE_DEADLINE_MS);
  });
});

describe('applyMigrations', () => {
  it('wakes the cluster, then runs the migrator against it', async () => {
    const { client, statements } = mockedClient();

    await applyMigrations(client, target);

    expect(statements()[0]).toBe('select 1');
    expect(statements().join('\n')).toContain('__drizzle_migrations');
  });
});
