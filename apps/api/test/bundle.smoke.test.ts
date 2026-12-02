// Runs the esbuild bundle the way production does: the .mjs files from a folder with no
// node_modules, in a clean environment, with `require()` of ES modules switched off as it is in
// Lambda. A missing @Inject, an unbundled dependency or a CJS/ESM mix-up only shows up here, not in
// the unit tests, which load the TypeScript sources.
import { type ChildProcess, spawn } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import net from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { build } from 'esbuild';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { bundleOptions } from '../scripts/bundle.mjs';
import { ERROR_MARKER } from './fixtures/boom.module';

const NODE_FLAGS = ['--no-experimental-require-module'];
const validEnv = { NODE_ENV: 'test', DB_DRIVER: 'node-postgres', DATABASE_URL: 'postgres://localhost:1/none' };

let bundleDir = '';
const running: ChildProcess[] = [];

// Imports lambda.mjs with a dynamic import() and calls the handler, like Lambda's runtime does.
const lambdaRunner = `
import { text } from 'node:stream/consumers';
const { handler } = await import(new URL('./lambda.mjs', import.meta.url));
for (const event of JSON.parse(await text(process.stdin))) {
  const result = await handler(event, { awsRequestId: event.requestContext.requestId });
  process.stdout.write('RESULT:' + JSON.stringify(result) + '\\n');
}
process.exit(0);
`;

beforeAll(async () => {
  bundleDir = await mkdtemp(join(tmpdir(), 'lontrama-bundle-'));
  await build({
    ...bundleOptions({
      entryPoints: {
        main: resolve('src/main.ts'),
        lambda: resolve('src/lambda.ts'),
        'boom-main': resolve('test/fixtures/boom-main.ts'),
      },
      outdir: bundleDir,
    }),
    logLevel: 'silent',
  });
  await writeFile(join(bundleDir, 'run-lambda.mjs'), lambdaRunner);
}, 60_000);

afterAll(async () => {
  for (const child of running) child.kill();
  await rm(bundleDir, { recursive: true, force: true });
});

function start(file: string, env: Record<string, string>, stdin?: string) {
  const child = spawn(process.execPath, [...NODE_FLAGS, join(bundleDir, file)], {
    cwd: bundleDir,
    env,
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  running.push(child);
  let output = '';
  child.stdout.on('data', (chunk: Buffer) => (output += chunk.toString()));
  child.stderr.on('data', (chunk: Buffer) => (output += chunk.toString()));
  child.stdin.end(stdin);
  const exited = new Promise<number | null>((done) => child.on('exit', done));
  return { child, output: () => output, exited };
}

async function freePort(): Promise<number> {
  const server = net.createServer();
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  const { port } = server.address() as net.AddressInfo;
  await new Promise((done) => server.close(done));
  return port;
}

// The server logs after it has answered, so wait for the line instead of guessing a delay.
async function until(condition: () => boolean, timeoutMs = 5_000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (!condition() && Date.now() < deadline) await new Promise((done) => setTimeout(done, 25));
}

async function startServer(file: string) {
  const port = await freePort();
  const server = start(file, { ...validEnv, PORT: String(port) });
  const url = `http://127.0.0.1:${port}`;
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const ready = await fetch(`${url}/health`).then((r) => r.ok, () => false);
    if (ready) return { ...server, url };
    await new Promise((done) => setTimeout(done, 100));
  }
  throw new Error(`${file} did not start:\n${server.output()}`);
}

function apiEvent(path: string, sourceIp: string, requestId: string, headers: Record<string, string> = {}) {
  return {
    version: '2.0',
    routeKey: '$default',
    rawPath: path,
    rawQueryString: '',
    headers: { host: 'api.example', ...headers },
    requestContext: {
      accountId: '1',
      apiId: 'api',
      domainName: 'api.example',
      domainPrefix: 'api',
      http: { method: 'GET', path, protocol: 'HTTP/1.1', sourceIp, userAgent: 'smoke' },
      requestId,
      routeKey: '$default',
      stage: '$default',
      time: '',
      timeEpoch: 0,
    },
    isBase64Encoded: false,
  };
}

interface LambdaResult {
  statusCode: number;
  headers: Record<string, string>;
  body: string;
}

async function invokeLambda(events: unknown[], env: Record<string, string> = validEnv) {
  const run = start('run-lambda.mjs', env, JSON.stringify(events));
  const code = await run.exited;
  const results = run
    .output()
    .split('\n')
    .filter((line) => line.startsWith('RESULT:'))
    .map((line) => JSON.parse(line.slice('RESULT:'.length)) as LambdaResult);
  return { code, results, output: run.output() };
}

describe('main.mjs', () => {
  it('starts and answers /health with a request id', async () => {
    const server = await startServer('main.mjs');
    const response = await fetch(`${server.url}/health`);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ status: 'ok' });
    expect(response.headers.get('x-request-id')).toBeTruthy();
    server.child.kill();
  }, 30_000);

  it('refuses to start without its variables, and names them', async () => {
    const run = start('main.mjs', {});
    expect(await run.exited).not.toBe(0);
    for (const name of ['NODE_ENV', 'DB_DRIVER']) expect(run.output()).toContain(name);
  });

  it('refuses to start on a wrong value without echoing it', async () => {
    const password = ['not', 'a', 'real', 'password'].join('-');
    const run = start('main.mjs', { ...validEnv, DATABASE_URL: `mysql://user:${password}@host/db` });
    expect(await run.exited).not.toBe(0);
    expect(run.output()).toContain('DATABASE_URL');
    expect(run.output()).not.toContain(password);
  });
});

describe('a database error inside a handler', () => {
  it.each(['/boom', '/boom/pg'])('%s logs only the class name and status, never the message', async (path) => {
    const server = await startServer('boom-main.mjs');
    const response = await fetch(`${server.url}${path}`);
    const body = (await response.json()) as { requestId: string };
    await until(() => server.output().includes('Request failed'));
    server.child.kill();

    expect(response.status).toBe(500);
    expect(body.requestId).toBe(response.headers.get('x-request-id'));
    expect(JSON.stringify(body)).not.toContain(ERROR_MARKER);
    expect(server.output()).not.toContain(ERROR_MARKER);
    const failure = server
      .output()
      .split('\n')
      .filter((line) => line.startsWith('{'))
      .map((line) => JSON.parse(line) as Record<string, unknown>)
      .find((line) => line.msg === 'Request failed');
    expect(failure).toMatchObject({ status: 500, req: { id: body.requestId } });
    expect(failure?.type).toBe(path === '/boom/pg' ? 'DatabaseError' : 'Error');
  }, 30_000);
});

describe('lambda.mjs', () => {
  it('answers an API Gateway event with the gateway request id', async () => {
    const { code, results } = await invokeLambda([apiEvent('/health', '9.9.9.9', 'rid-1')]);
    expect(code).toBe(0);
    expect(results[0]?.statusCode).toBe(200);
    expect(results[0]?.headers['x-request-id']).toBe('rid-1');
    expect(JSON.parse(results[0]?.body ?? '{}')).toMatchObject({ status: 'ok' });
  }, 30_000);

  // Builds the Data API client from the bundle; /health sends nothing to AWS.
  it('starts with the Data API driver', async () => {
    const env = {
      NODE_ENV: 'test',
      DB_DRIVER: 'data-api',
      DB_RESOURCE_ARN: 'arn:cluster',
      DB_SECRET_ARN: 'arn:secret',
      DB_NAME: 'app',
      AWS_REGION: 'us-east-1',
    };
    const { code, results } = await invokeLambda([apiEvent('/health', '9.9.9.9', 'rid-1')], env);
    expect(code).toBe(0);
    expect(results[0]?.statusCode).toBe(200);
  }, 30_000);

  it('logs a successful request as completed, not aborted', async () => {
    const { output } = await invokeLambda([apiEvent('/health', '9.9.9.9', 'rid-1')]);
    expect(output).toContain('"msg":"request completed"');
    expect(output).not.toContain('request aborted');
  }, 30_000);

  it('rate limits by the event sourceIp and ignores a spoofed X-Forwarded-For', async () => {
    const spoofed = (index: number) =>
      apiEvent('/health/ready', '9.9.9.9', `r-${index}`, { 'x-forwarded-for': `10.0.0.${index}` });
    const events = Array.from({ length: 60 }, (_, index) => spoofed(index));
    events.push(spoofed(60), apiEvent('/health/ready', '8.8.8.8', 'r-other', { 'x-forwarded-for': '10.0.0.1' }));
    const { results } = await invokeLambda(events);
    expect(results).toHaveLength(62);
    // No database in the smoke test, so a counted request answers 503; the 61st is cut off with 429.
    expect(results.slice(0, 60).every((result) => result.statusCode === 503)).toBe(true);
    expect(results[60]?.statusCode).toBe(429);
    expect(results[61]?.statusCode).toBe(503);
  }, 60_000);

  // The payload docs/deploy.md invokes the function with, since API Gateway doesn't route readiness.
  it('answers the readiness event kept for a direct invoke', async () => {
    const event = JSON.parse(await readFile(resolve('events/health-ready.json'), 'utf8')) as unknown;
    const { code, results } = await invokeLambda([event]);
    expect(code).toBe(0);
    // No database in the smoke test, so the route is reached and answers 503.
    expect(results[0]?.statusCode).toBe(503);
  }, 30_000);

  it('fails the invocation on a wrong environment and names the variables', async () => {
    const { code, output } = await invokeLambda([apiEvent('/health', '9.9.9.9', 'rid-1')], {});
    expect(code).not.toBe(0);
    expect(output).toContain('DB_DRIVER');
  }, 30_000);
});
