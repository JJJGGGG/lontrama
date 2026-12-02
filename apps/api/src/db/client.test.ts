import { createDbClient } from './client';

describe('createDbClient', () => {
  it('does not connect until the first query, and closes cleanly', async () => {
    // Nothing listens on this port: a connection attempt would fail the test.
    const onError = jest.fn();
    const client = createDbClient({ dbDriver: 'node-postgres', databaseUrl: 'postgres://localhost:1/none' }, onError);
    await expect(client.close()).resolves.toBeUndefined();
    expect(onError).not.toHaveBeenCalled();
  });
});
