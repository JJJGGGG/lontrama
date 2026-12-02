import {
  BeginTransactionCommand,
  CommitTransactionCommand,
  ExecuteStatementCommand,
  RDSDataClient,
  RollbackTransactionCommand,
} from '@aws-sdk/client-rds-data';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { addResumeRetry, RESUME_RETRY_DEADLINE_MS, RESUME_RETRY_DELAY_MS } from './data-api-retry';

const target = { resourceArn: 'arn:cluster', secretArn: 'arn:secret' };
const execute = () => new ExecuteStatementCommand({ ...target, sql: 'select 1' });

function failure(name: string): Error {
  return Object.assign(new Error('failed'), { name });
}

// A client whose network call is replaced, so nothing leaves the test.
function mockedClient() {
  const client = new RDSDataClient({ region: 'us-east-1' });
  const send = vi.spyOn(client, 'send');
  addResumeRetry(client);
  return { client, send };
}

describe('addResumeRetry', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it.each([
    ['ExecuteStatement', execute],
    ['BeginTransaction', () => new BeginTransactionCommand(target)],
  ])('retries %s until the cluster has resumed', async (_name, command) => {
    const { client, send } = mockedClient();
    send
      .mockRejectedValueOnce(failure('DatabaseResumingException'))
      .mockRejectedValueOnce(failure('DatabaseResumingException'))
      .mockResolvedValue({ done: true } as never);

    const result = client.send(command() as ExecuteStatementCommand);
    await vi.advanceTimersByTimeAsync(2 * RESUME_RETRY_DELAY_MS);

    await expect(result).resolves.toEqual({ done: true });
    expect(send).toHaveBeenCalledTimes(3);
  });

  it('passes send options through', async () => {
    const { client, send } = mockedClient();
    send.mockResolvedValue({} as never);
    const options = { requestTimeout: 1 };

    await client.send(execute(), options);

    expect(send.mock.calls[0]?.[1]).toBe(options);
  });

  it('gives up at the deadline and throws the resuming error', async () => {
    const { client, send } = mockedClient();
    send.mockRejectedValue(failure('DatabaseResumingException'));
    const startedAt = Date.now();

    const result = expect(client.send(execute())).rejects.toMatchObject({ name: 'DatabaseResumingException' });
    await vi.runAllTimersAsync();
    await result;

    expect(Date.now() - startedAt).toBe(RESUME_RETRY_DEADLINE_MS);
    expect(send).toHaveBeenCalledTimes(RESUME_RETRY_DEADLINE_MS / RESUME_RETRY_DELAY_MS + 1);
  });

  it('does not retry any other error', async () => {
    const { client, send } = mockedClient();
    send.mockRejectedValue(failure('DatabaseErrorException'));

    await expect(client.send(execute())).rejects.toMatchObject({ name: 'DatabaseErrorException' });
    expect(send).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['CommitTransaction', new CommitTransactionCommand({ ...target, transactionId: 't' })],
    ['RollbackTransaction', new RollbackTransactionCommand({ ...target, transactionId: 't' })],
  ])('never retries %s', async (_name, command) => {
    const { client, send } = mockedClient();
    send.mockRejectedValue(failure('DatabaseResumingException'));

    await expect(client.send(command as CommitTransactionCommand)).rejects.toThrow();
    expect(send).toHaveBeenCalledTimes(1);
  });
});
