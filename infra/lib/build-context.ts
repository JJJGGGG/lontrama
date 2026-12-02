import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

export const REPO_ROOT = resolve(import.meta.dirname, '../..');
export const DOCKERFILE = 'apps/api/Dockerfile';

// The image builds from the repo root. By itself CDK reads only a .dockerignore there, so without
// this list it would copy local secrets into cdk.out. The patterns need IgnoreMode.DOCKER.
export function contextExcludes(repoRoot: string): string[] {
  return readFileSync(join(repoRoot, `${DOCKERFILE}.dockerignore`), 'utf8')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '' && !line.startsWith('#'));
}
