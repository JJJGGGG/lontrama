import { createApp } from '../../src/app';
import { loadEnv } from '../../src/config/env';
import { BoomModule } from './boom.module';

// main.ts plus the routes that fail on purpose. The smoke test bundles it like the real entries.
const config = loadEnv(process.env);
const app = await createApp(config, { extraModules: [BoomModule] });
await app.listen(config.port);
