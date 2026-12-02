import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import type { AppConfig } from './config/env';

// Shared by main.ts and lambda.ts, so both entry points build the same app.
export async function createApp(config: AppConfig) {
  const app = await NestFactory.create(AppModule.register(config));
  await app.init();
  return app;
}
