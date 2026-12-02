import { z } from 'zod';
import { isDevBuild } from './build';

export interface AppEnv {
  /** API base URL without a trailing slash. */
  apiUrl: string;
}

export type EnvResult = { ok: true; env: AppEnv } | { ok: false; reason: string };

const urlSchema = z.url({ protocol: /^https?$/ });

// React Native's URL polyfill has thrown "not implemented" on username and password, so the checks
// below work on the string instead of on URL getters.
const hasCredentials = (value: string) => /^https?:\/\/[^/?#]*@/i.test(value);
const isHttp = (value: string) => /^http:/i.test(value);

function problemWith(value: string, allowHttp: boolean): string | undefined {
  if (!value) return 'EXPO_PUBLIC_API_URL is not set';
  if (!urlSchema.safeParse(value).success) return 'EXPO_PUBLIC_API_URL is not a valid http(s) URL';
  if (hasCredentials(value)) return 'EXPO_PUBLIC_API_URL must not contain credentials';
  if (isHttp(value) && !allowHttp) return 'EXPO_PUBLIC_API_URL must use https in this build';
  return undefined;
}

/** Pure validation; the reason never includes the value itself. */
export function parseEnv(raw: { apiUrl: string | undefined }, policy: { allowHttp: boolean }): EnvResult {
  const value = (raw.apiUrl ?? '').trim();
  const reason = problemWith(value, policy.allowHttp);
  if (reason) return { ok: false, reason };
  return { ok: true, env: { apiUrl: value.replace(/\/+$/, '') } };
}

/** Reads the value Metro inlined at bundle time. The literal property access is required for that. */
export function loadEnv(): EnvResult {
  return parseEnv({ apiUrl: process.env.EXPO_PUBLIC_API_URL }, { allowHttp: isDevBuild });
}
