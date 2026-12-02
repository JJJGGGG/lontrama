import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Template } from 'aws-cdk-lib/assertions';
import { afterAll } from 'vitest';
import { buildApp } from '../lib/app.ts';

type Cleanup = (remove: () => void) => void;

// A temporary folder, removed after the test file; inside a test, pass onTestFinished instead.
export function temporaryFolder(cleanUp: Cleanup = afterAll): string {
  const folder = mkdtempSync(join(tmpdir(), 'lontrama-infra-'));
  cleanUp(() => rmSync(folder, { recursive: true, force: true }));
  return folder;
}

// Without asset staging, so the repo isn't copied just to look at the template.
export function synthTemplate() {
  const { stack } = buildApp({ outdir: temporaryFolder(), context: { 'aws:cdk:disable-asset-staging': true } });
  return { stack, template: Template.fromStack(stack) };
}

export interface Resource {
  Type: string;
  Properties?: Record<string, unknown>;
}

export const resourcesOf = (template: Template) =>
  Object.values(template.toJSON().Resources as Record<string, Resource>);
