import { z } from 'zod';

export const APP_CONFIG = Symbol('APP_CONFIG');

export interface NodePostgresConfig {
  dbDriver: 'node-postgres';
  databaseUrl: string;
}

export interface DataApiConfig {
  dbDriver: 'data-api';
  dbResourceArn: string;
  dbSecretArn: string;
  dbName: string;
}

export type DbConfig = NodePostgresConfig | DataApiConfig;

export type AppConfig = DbConfig & {
  nodeEnv: 'development' | 'test' | 'production';
  port: number;
  logLevel: 'debug' | 'info' | 'warn' | 'error';
  corsOrigins: string[];
  trustProxyHops: number;
};

// Wildcards are not origins, so CORS can only be opened to listed origins.
const isHttpOrigin = (value: string) =>
  URL.canParse(value) && /^https?:$/.test(new URL(value).protocol) && new URL(value).origin === value;
const corsOrigin = z.string().refine(isHttpOrigin, { message: 'must be an http(s) origin without a path or trailing slash' });

const appSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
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

const arn = z.string().startsWith('arn:', { message: 'must be an ARN' });

// Each driver requires only its own variables.
const dbSchema = z.discriminatedUnion('DB_DRIVER', [
  z.object({ DB_DRIVER: z.literal('node-postgres'), DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }) }),
  z.object({ DB_DRIVER: z.literal('data-api'), DB_RESOURCE_ARN: arn, DB_SECRET_ARN: arn, DB_NAME: z.string().min(1) }),
]);

const envSchema = z.intersection(appSchema, dbSchema);

function toDbConfig(values: z.infer<typeof dbSchema>): DbConfig {
  if (values.DB_DRIVER === 'node-postgres') return { dbDriver: values.DB_DRIVER, databaseUrl: values.DATABASE_URL };
  return {
    dbDriver: values.DB_DRIVER,
    dbResourceArn: values.DB_RESOURCE_ARN,
    dbSecretArn: values.DB_SECRET_ARN,
    dbName: values.DB_NAME,
  };
}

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
    ...toDbConfig(values),
    corsOrigins: values.CORS_ORIGINS,
    trustProxyHops: values.TRUST_PROXY_HOPS,
  };
}
