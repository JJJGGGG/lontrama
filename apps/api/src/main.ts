import { createApp } from './app';
import { EnvError, loadEnv } from './config/env';

async function main(): Promise<void> {
  const config = loadEnv(process.env);
  const app = await createApp(config);
  app.enableShutdownHooks();
  await app.listen(config.port);
}

// Startup failures print the error's name only, except EnvError, which names variables and never values.
main().catch((error: unknown) => {
  const reason = error instanceof EnvError ? error.message : `Startup failed: ${error instanceof Error ? error.name : 'unknown error'}`;
  process.stderr.write(`${reason}\n`);
  process.exit(1);
});
