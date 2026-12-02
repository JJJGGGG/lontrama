import { ExecuteStatementCommand, RDSDataClient } from '@aws-sdk/client-rds-data';
import { sql } from 'drizzle-orm';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createDbClient } from './client';

describe('createDbClient with node-postgres', () => {
  it('does not connect until the first query, and closes cleanly', async () => {
    // Nothing listens on this port: a connection attempt would fail the test.
    const onError = vi.fn();
    const client = createDbClient({ dbDriver: 'node-postgres', databaseUrl: 'postgres://localhost:1/none' }, onError);
    await expect(client.close()).resolves.toBeUndefined();
    expect(onError).not.toHaveBeenCalled();
  });
});

describe('createDbClient with the Data API', () => {
  const config = {
    dbDriver: 'data-api',
    dbResourceArn: 'arn:cluster',
    dbSecretArn: 'arn:secret',
    dbName: 'app',
  } as const;

  afterEach(() => vi.useRealTimers());

  function setUp() {
    const rds = new RDSDataClient({ region: 'us-east-1' });
    const send = vi.spyOn(rds, 'send').mockResolvedValue({ records: [], columnMetadata: [] } as never);
    const destroy = vi.spyOn(rds, 'destroy');
    return { client: createDbClient(config, vi.fn(), () => rds), send, destroy };
  }

  it('sends statements to the configured cluster, secret and database', async () => {
    const { client, send } = setUp();

    await client.db.execute(sql`select 1`);

    const command = send.mock.calls[0]?.[0] as ExecuteStatementCommand;
    expect(command).toBeInstanceOf(ExecuteStatementCommand);
    expect(command.input).toMatchObject({
      resourceArn: 'arn:cluster',
      secretArn: 'arn:secret',
      database: 'app',
      sql: 'select 1',
    });
  });

  it('retries a statement while the cluster resumes', async () => {
    vi.useFakeTimers();
    const { client, send } = setUp();
    send.mockRejectedValueOnce(Object.assign(new Error('paused'), { name: 'DatabaseResumingException' }));

    const query = Promise.resolve(client.db.execute(sql`select 1`));
    await vi.runAllTimersAsync();

    await expect(query).resolves.toBeDefined();
    expect(send).toHaveBeenCalledTimes(2);
  });

  it('destroys the client on close', async () => {
    const { client, destroy } = setUp();
    await client.close();
    expect(destroy).toHaveBeenCalledTimes(1);
  });
});
