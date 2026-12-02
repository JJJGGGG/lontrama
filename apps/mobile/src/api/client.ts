import { errorResponseSchema } from '@lontrama/contracts';
import type { z } from 'zod';
import { ApiContractError, ApiNetworkError, ApiResponseError } from './errors';

export interface ApiClient {
  /** GET `path` and return the body parsed with `schema`; the raw JSON is never returned. */
  get<T>(path: string, schema: z.ZodType<T>): Promise<T>;
}

export interface ApiClientOptions {
  baseUrl: string;
  fetchFn?: typeof fetch;
  timeoutMs?: number;
}

const DEFAULT_TIMEOUT_MS = 10_000;

// A path stays on the base URL's host: it starts with a single slash and has no `@`, `\\` or `..`.
const SAFE_PATH = /^\/(?!\/)[\w\-.~%/]*(\?[\w\-.~%=&]*)?$/;

function assertSafePath(path: string): void {
  if (!SAFE_PATH.test(path) || path.split(/[/?]/).includes('..')) throw new Error('Invalid API path');
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return undefined;
  }
}

function toResponseError(status: number, body: unknown): ApiResponseError {
  const parsed = errorResponseSchema.safeParse(body);
  return new ApiResponseError(status, parsed.success ? parsed.data : undefined);
}

export function createApiClient({
  baseUrl,
  fetchFn = fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS,
}: ApiClientOptions): ApiClient {
  const base = baseUrl.replace(/\/+$/, '');
  async function get<T>(path: string, schema: z.ZodType<T>): Promise<T> {
    assertSafePath(path);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetchFn(`${base}${path}`, {
        method: 'GET',
        redirect: 'error', // a redirect could send later auth headers to another origin
        headers: { accept: 'application/json' },
        signal: controller.signal,
      }).catch(() => {
        throw new ApiNetworkError();
      });
      const body = await readJson(response);
      if (controller.signal.aborted) throw new ApiNetworkError(); // the timeout hit while reading the body
      if (!response.ok) throw toResponseError(response.status, body);
      const parsed = schema.safeParse(body);
      if (!parsed.success) throw new ApiContractError(path);
      return parsed.data;
    } finally {
      clearTimeout(timer);
    }
  }
  return { get };
}
