import { healthResponseSchema } from '@lontrama/contracts';
import { createApiClient } from './client';
import { ApiContractError, ApiNetworkError, ApiResponseError } from './errors';

function reply(status: number, body: unknown): typeof fetch {
  return jest.fn(async () => ({
    ok: status >= 200 && status < 300,
    status,
    json: async () => {
      if (body === undefined) throw new SyntaxError('not json');
      return body;
    },
  })) as unknown as typeof fetch;
}

const clientWith = (fetchFn: typeof fetch) => createApiClient({ baseUrl: 'http://api.test', fetchFn });
const get = (fetchFn: typeof fetch) => clientWith(fetchFn).get('/health', healthResponseSchema);

describe('createApiClient', () => {
  afterEach(() => jest.useRealTimers());

  it('returns the body parsed with the schema, without unknown keys', async () => {
    const fetchFn = reply(200, { status: 'ok', version: '1.2.3', extra: true });
    await expect(get(fetchFn)).resolves.toEqual({ status: 'ok', version: '1.2.3' });
    expect(fetchFn).toHaveBeenCalledWith('http://api.test/health', expect.objectContaining({ method: 'GET' }));
  });

  it('rejects a 2xx body that does not match the schema', async () => {
    await expect(get(reply(200, { status: 'down', version: '1' }))).rejects.toBeInstanceOf(ApiContractError);
  });

  it('rejects a 2xx body that is not JSON', async () => {
    await expect(get(reply(200, undefined))).rejects.toBeInstanceOf(ApiContractError);
  });

  it('parses an error response with the error contract', async () => {
    const body = { statusCode: 503, message: 'Service Unavailable', requestId: 'req-1' };
    await expect(get(reply(503, body))).rejects.toMatchObject({ status: 503, error: body });
  });

  it('keeps the status when the error body does not match the error contract', async () => {
    const error = await get(reply(502, '<html>')).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiResponseError);
    expect(error).toMatchObject({ status: 502, error: undefined });
    expect((error as Error).message).not.toContain('html');
  });

  it('turns a failed fetch into ApiNetworkError', async () => {
    const fetchFn = jest.fn().mockRejectedValue(new TypeError('Network request failed')) as unknown as typeof fetch;
    await expect(get(fetchFn)).rejects.toBeInstanceOf(ApiNetworkError);
  });

  it('aborts the request after the timeout', async () => {
    jest.useFakeTimers();
    const fetchFn = jest.fn(
      (_url: string, init?: RequestInit) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
        }),
    ) as unknown as typeof fetch;
    const result = createApiClient({ baseUrl: 'http://api.test', fetchFn, timeoutMs: 50 })
      .get('/health', healthResponseSchema)
      .catch((e: unknown) => e);
    await jest.advanceTimersByTimeAsync(60);
    expect(await result).toBeInstanceOf(ApiNetworkError);
  });

  it('reports a timeout while reading the body as ApiNetworkError', async () => {
    jest.useFakeTimers();
    const fetchFn = jest.fn(async (_url: string, init?: RequestInit) => ({
      ok: true,
      status: 200,
      json: () =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
        }),
    })) as unknown as typeof fetch;
    const result = createApiClient({ baseUrl: 'http://api.test', fetchFn, timeoutMs: 50 })
      .get('/health', healthResponseSchema)
      .catch((e: unknown) => e);
    await jest.advanceTimersByTimeAsync(60);
    expect(await result).toBeInstanceOf(ApiNetworkError);
  });

  it('strips trailing slashes from the base URL and does not follow redirects', async () => {
    const fetchFn = reply(200, { status: 'ok', version: '1' });
    await createApiClient({ baseUrl: 'http://api.test//', fetchFn }).get('/health', healthResponseSchema);
    expect(fetchFn).toHaveBeenCalledWith('http://api.test/health', expect.objectContaining({ redirect: 'error' }));
  });

  it.each(['health', '//evil.example/x', '/@evil.example/x', '/a/../b', '/a\\b', '/a#frag', ''])(
    'rejects the path %p without calling fetch',
    async (path) => {
      const fetchFn = reply(200, {});
      await expect(clientWith(fetchFn).get(path, healthResponseSchema)).rejects.toThrow('Invalid API path');
      expect(fetchFn).not.toHaveBeenCalled();
    },
  );

  it('accepts a path with a query string', async () => {
    const fetchFn = reply(200, { status: 'ok', version: '1' });
    await clientWith(fetchFn).get('/health?verbose=1', healthResponseSchema);
    expect(fetchFn).toHaveBeenCalledWith('http://api.test/health?verbose=1', expect.anything());
  });
});
