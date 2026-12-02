import { BeginTransactionCommand, ExecuteStatementCommand, type RDSDataClient } from '@aws-sdk/client-rds-data';

// A paused Aurora cluster resumes in about 15 s. The deadline leaves 8 s of a 28 s Lambda
// timeout, which stays under HTTP API's 30 s.
export const RESUME_RETRY_DELAY_MS = 2_000;
// No attempt starts later than this after the first one.
export const RESUME_RETRY_DEADLINE_MS = 20_000;

// The API reference says such a request "was cancelled" and to "try again". That the statement did
// not run is our reading, not an explicit guarantee (.claude/rules/api-architecture.md). Only these
// two commands are retried: never a commit or a rollback.
function isRetryable(command: unknown): boolean {
  return command instanceof ExecuteStatementCommand || command instanceof BeginTransactionCommand;
}

const isResuming = (error: unknown) => error instanceof Error && error.name === 'DatabaseResumingException';

const sleep = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

export async function retryWhileResuming<T>(
  attempt: () => Promise<T>,
  deadlineMs: number = RESUME_RETRY_DEADLINE_MS,
): Promise<T> {
  const deadline = Date.now() + deadlineMs;
  for (;;) {
    try {
      return await attempt();
    } catch (error) {
      if (!isResuming(error) || Date.now() + RESUME_RETRY_DELAY_MS > deadline) throw error;
      await sleep(RESUME_RETRY_DELAY_MS);
    }
  }
}

type Send = (command: unknown, ...options: unknown[]) => Promise<unknown>;

// Wraps the client's send, which is all drizzle calls. A retry resends the same command object, and
// drizzle rewrites a prepared query's parameters in it on each run, so don't share a .prepare()d
// query between concurrent requests.
export function addResumeRetry(client: RDSDataClient): RDSDataClient {
  const send = client.send.bind(client) as Send;
  const sendWithRetry: Send = (command, ...options) => {
    const attempt = () => send(command, ...options);
    return isRetryable(command) ? retryWhileResuming(attempt) : attempt();
  };
  client.send = sendWithRetry as RDSDataClient['send'];
  return client;
}
