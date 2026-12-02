import type { BuildOptions } from 'esbuild';

export function bundleOptions(options: {
  entryPoints: Record<string, string>;
  outdir: string;
}): BuildOptions;
