import { z } from 'zod';

export const APP_CONFIG = Symbol('APP_CONFIG');

export interface AppConfig {
  nodeEnv: 'development' | 'test' | 'production';
  port: number;
  logLevel: 'debug' | 'info' | 'warn' | 'error';
  dbDriver: 'node-postgres';
  databaseUrl: string;
  corsOrigins: string[];
  trustProxyHops: number;
}

// Wildcards are not origins, so CORS can only be opened to listed origins.
const isHttpOrigin = (value: string) =>
  URL.canParse(value) && /^https?:$/.test(new URL(value).protocol) && new URL(value).origin === value;
const corsOrigin = z.string().refine(isHttpOrigin, { message: 'must be an http(s) origin without a path or trailing slash' });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
  DB_DRIVER: z.enum(['node-postgres']),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  // Comma-separated. Empty means CORS stays closed.
  CORS_ORIGINS: z
    .string()
    .default('')
    .transform((value) =>
      value
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean),
    )
    .pipe(z.array(corsOrigin)),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(10).default(0),
});

export class EnvError extends Error {
  override readonly name = 'EnvError';
}

// Messages name variables and reasons only: values can hold secrets (DATABASE_URL has a password).
function describeProblems(error: z.ZodError): string {
  const problems = error.issues.map((issue) => `${issue.path.join('.') || '(root)'}: ${issue.message}`);
  return `Invalid environment, the app will not start. ${problems.join('; ')}`;
}

export function loadEnv(env: Record<string, string | undefined>): AppConfig {
  const parsed = envSchema.safeParse(env);
  if (!parsed.success) throw new EnvError(describeProblems(parsed.error));
  const values = parsed.data;
  return {
    nodeEnv: values.NODE_ENV,
    port: values.PORT,
    logLevel: values.LOG_LEVEL,
    dbDriver: values.DB_DRIVER,
    databaseUrl: values.DATABASE_URL,
    corsOrigins: values.CORS_ORIGINS,
    trustProxyHops: values.TRUST_PROXY_HOPS,
  };
}
