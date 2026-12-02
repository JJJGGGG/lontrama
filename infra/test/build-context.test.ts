import { copyFileSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { describe, expect, it, onTestFinished } from 'vitest';
import { buildApp } from '../lib/app.ts';
import { DOCKERFILE, REPO_ROOT } from '../lib/build-context.ts';
import { temporaryFolder } from './helpers.ts';

const KEPT = ['.env.example', 'package.json', 'apps/api/src/main.ts', 'infra/package.json'];

// Made-up files with the names real secrets go by.
const LEFT_OUT = [
  '.env',
  '.env.local',
  'apps/api/.env',
  'certificate.pem',
  'apps/api/signing.key',
  'upload.keystore',
  'apps/mobile/auth.p8',
  'dist.p12',
  'apps/mobile/release.jks',
  'app.mobileprovision',
  'key.orig.bin',
  'apps/api/aws-credentials.json',
  'credentials.json',
  'google-service-account.json',
  'credentials/token',
  'apps/mobile/credentials/token',
  '.aws/config',
  'node_modules/dependency/index.js',
  'infra/cdk.out/asset.old/file',
];

function fakeRepo(): string {
  const root = temporaryFolder(onTestFinished);
  for (const file of [...KEPT, ...LEFT_OUT, DOCKERFILE]) {
    mkdirSync(join(root, dirname(file)), { recursive: true });
    writeFileSync(join(root, file), 'made up');
  }
  const ignoreFile = `${DOCKERFILE}.dockerignore`;
  copyFileSync(join(REPO_ROOT, ignoreFile), join(root, ignoreFile));
  return root;
}

function stagedFiles(outdir: string): string[] {
  const asset = readdirSync(outdir).find((name) => name.startsWith('asset.'));
  if (!asset) throw new Error('no asset was staged');
  const root = join(outdir, asset);
  return readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(root, join(entry.parentPath, entry.name)));
}

describe('Docker build context', () => {
  it('copies the sources into the cloud assembly, and none of the secret files', () => {
    const outdir = temporaryFolder(onTestFinished);
    buildApp({ outdir, repoRoot: fakeRepo() }).app.synth();

    const staged = stagedFiles(outdir);

    expect(staged).toEqual(expect.arrayContaining([...KEPT, DOCKERFILE]));
    expect(staged.filter((file) => LEFT_OUT.includes(file))).toEqual([]);
  });
});
