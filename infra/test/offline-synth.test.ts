import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it, onTestFinished } from 'vitest';
import { OFFLINE_SYNTH_ARGS, offlineEnv } from '../scripts/offline.mjs';
import { temporaryFolder } from './helpers.ts';

describe('offlineEnv', () => {
  it('drops AWS and CDK variables, and points the AWS config files at nothing', () => {
    const env = offlineEnv({
      PATH: '/bin',
      AWS_PROFILE: 'p',
      AWS_ACCESS_KEY_ID: 'k',
      AWS_CONTAINER_CREDENTIALS_FULL_URI: 'u',
      CDK_DEFAULT_ACCOUNT: '1',
    });
    expect(env).toEqual({
      PATH: '/bin',
      AWS_CONFIG_FILE: '/dev/null',
      AWS_SHARED_CREDENTIALS_FILE: '/dev/null',
      AWS_EC2_METADATA_DISABLED: 'true',
      CDK_DISABLE_CLI_TELEMETRY: 'true',
    });
  });

  it('forbids lookups, notices and version reporting', () => {
    expect(OFFLINE_SYNTH_ARGS).toEqual(['synth', '--no-lookups', '--no-notices', '--no-version-reporting']);
  });
});

// Runs an entry the way the CDK CLI does, with no AWS variable at all.
function synth(entry: string) {
  const outdir = temporaryFolder(onTestFinished);
  const { status, stdout, stderr } = spawnSync(process.execPath, [resolve(entry)], {
    env: {
      ...offlineEnv({ PATH: process.env.PATH }),
      CDK_OUTDIR: outdir,
      // Only the checks matter here; build-context.test.ts covers what gets copied.
      CDK_CONTEXT_JSON: JSON.stringify({ 'aws:cdk:disable-asset-staging': true }),
    },
    encoding: 'utf8',
  });
  return { status, output: stdout + stderr, outdir };
}

describe('synth', () => {
  it('passes cdk-nag offline', () => {
    const { status, output, outdir } = synth('bin/app.ts');
    expect(status, output).toBe(0);
    expect(existsSync(join(outdir, 'lontrama-dev.template.json'))).toBe(true);
  });

  // Proves the checks are wired: otherwise the test above would pass with cdk-nag switched off.
  it('fails on a finding nobody acknowledged', () => {
    const { status, output } = synth('test/fixtures/finding-app.ts');
    expect(status).not.toBe(0);
    expect(output).toContain('AwsSolutions-');
  });
});
