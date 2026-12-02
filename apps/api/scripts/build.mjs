import { build } from 'esbuild';
import { bundleOptions } from './bundle.mjs';

// dist/main.mjs is the normal server; dist/lambda.mjs exports the Lambda handler.
await build(
  bundleOptions({ entryPoints: { main: 'src/main.ts', lambda: 'src/lambda.ts' }, outdir: 'dist' }),
);
