// esbuild options shared by `npm run build`, `npm run dev` and the bundle smoke test, so all three
// produce the bundle Lambda will run.

// Nest loads these only when a feature that needs them is used (microservices, websockets, validation
// pipes, mapped types). The API uses none, so they stay out of the bundle.
const optionalNestPackages = [
  '@nestjs/microservices',
  '@nestjs/websockets',
  '@nestjs/platform-fastify',
  '@nestjs/mapped-types',
  'class-transformer',
  'class-validator',
];

// @nestjs/throttler is still CommonJS and calls require() on Node built-ins, which fails inside an
// ES module bundle ("Dynamic require of net is not supported"). This gives those calls a require().
// It does not rely on CJS loading ESM at runtime, which Lambda disables: everything is bundled.
// Remove it once @nestjs/throttler ships ESM (.claude/rules/api-architecture.md).
const requireBanner = [
  "import { createRequire as __createRequire } from 'node:module';",
  'const require = __createRequire(import.meta.url);',
].join('\n');

export function bundleOptions({ entryPoints, outdir }) {
  return {
    entryPoints,
    outdir,
    outExtension: { '.js': '.mjs' },
    bundle: true,
    platform: 'node',
    target: 'node24',
    format: 'esm',
    sourcemap: true,
    legalComments: 'none',
    // The logs name an error by its class. Without this, bundling renames colliding classes (DatabaseError2).
    keepNames: true,
    external: optionalNestPackages,
    banner: { js: requireBanner },
    logLevel: 'info',
  };
}
