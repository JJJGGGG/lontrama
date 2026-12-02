// Local development: rebuild on every change and restart the server. Replaces `nest start --watch`,
// which uses plain tsc and can't run the workspace packages that export TypeScript source.
import { spawn } from 'node:child_process';
import { context } from 'esbuild';
import { bundleOptions } from './bundle.mjs';

let server;

// Resolves once the child has exited, so the next server can bind the same port.
function stop(child) {
  if (!child || child.exitCode !== null) return Promise.resolve();
  const exited = new Promise((done) => child.once('exit', done));
  child.kill();
  return exited;
}

const restartServer = {
  name: 'restart-server',
  setup(build) {
    build.onEnd(async (result) => {
      if (result.errors.length > 0) return;
      await stop(server);
      server = spawn(
        process.execPath,
        ['--env-file=../../.env', '--enable-source-maps', 'dist/main.mjs'],
        { stdio: 'inherit' },
      );
    });
  },
};

const watcher = await context({
  ...bundleOptions({ entryPoints: { main: 'src/main.ts' }, outdir: 'dist' }),
  plugins: [restartServer],
});
await watcher.watch();

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, async () => {
    await stop(server);
    await watcher.dispose();
    process.exit(0);
  });
}
