import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import { Logger } from 'nestjs-pino';
import { AppModule, type AppOptions } from './app.module';
import type { AppConfig } from './config/env';

// HTTP setup that has to happen on the app, shared by main.ts, lambda.ts and the tests.
export function configureApp(app: NestExpressApplication, config: AppConfig): void {
  app.useLogger(app.get(Logger));
  // Hops of proxies to trust for X-Forwarded-For. 0 trusts none, so a client can't spoof its IP.
  app.set('trust proxy', config.trustProxyHops);
  app.use(helmet());
  // Closed unless origins are listed.
  app.enableCors({ origin: config.corsOrigins.length > 0 ? config.corsOrigins : false });
}

// Shared by main.ts and lambda.ts, so both entry points build the same app.
export async function createApp(config: AppConfig, options: AppOptions = {}) {
  const app = await NestFactory.create<NestExpressApplication>(AppModule.register(config, options), {
    bufferLogs: true,
  });
  configureApp(app, config);
  await app.init();
  return app;
}
