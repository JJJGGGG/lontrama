// Runs the lint-file hook as Claude Code does (JSON on stdin) against a temporary project
// and checks the exit code: 2 reports the edit back to Claude, 0 lets it pass. The project
// has a fake eslint that logs each run, because a skipped file and a clean file both exit 0.
import { spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join } from 'node:path';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const HOOK = join(import.meta.dirname, 'lint-file.mjs');
const FAILED = 2;
const PASSED = 0;

const FAKE_ESLINT = `#!/usr/bin/env node
const { appendFileSync } = require('node:fs');
const run = { cwd: process.cwd(), args: process.argv.slice(2) };
appendFileSync(process.env.FAKE_ESLINT_LOG, JSON.stringify(run) + '\\n');
process.stdout.write(process.env.FAKE_ESLINT_STDOUT ?? '');
process.stderr.write(process.env.FAKE_ESLINT_STDERR ?? '');
process.exitCode = Number(process.env.FAKE_ESLINT_EXIT ?? 0);
`;

function write(path, content = '', options) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content, options);
}

// `base` holds the project and anything a test needs outside of it.
function makeProject(t) {
  const base = realpathSync(mkdtempSync(join(tmpdir(), 'lint-file-')));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const root = join(base, 'project');
  write(join(root, 'package.json'), '{}');
  write(join(root, 'eslint.config.mjs'));
  write(join(root, 'node_modules', '.bin', 'eslint'), FAKE_ESLINT, { mode: 0o755 });
  return { base, root, log: join(base, 'eslint.log') };
}

// Built from scratch: under `npm test`, inherited npm_* variables and PATH entries would
// point npx at this repo instead of the temporary project.
function hookEnv(project) {
  return {
    PATH: [dirname(process.execPath), '/usr/bin', '/bin'].join(delimiter),
    HOME: project.base,
    CLAUDE_PROJECT_DIR: project.root,
    FAKE_ESLINT_LOG: project.log,
    npm_config_offline: 'true',
    npm_config_prefix: join(project.base, 'npm-prefix'),
    npm_config_update_notifier: 'false',
  };
}

function runHook(project, stdin, { env = {}, cwd = project.base } = {}) {
  return spawnSync(process.execPath, [HOOK], {
    input: stdin,
    encoding: 'utf8',
    cwd,
    env: { ...hookEnv(project), ...env },
    timeout: 30_000, // a hook that loops fails the test instead of hanging the suite
  });
}

function edit(project, filePath, options) {
  return runHook(project, JSON.stringify({ tool_name: 'Edit', tool_input: { file_path: filePath } }), options);
}

function eslintRuns(project) {
  if (!existsSync(project.log)) return [];
  return readFileSync(project.log, 'utf8').trim().split('\n').map((line) => JSON.parse(line));
}

function assertSkipped(project, result) {
  assert.equal(result.status, PASSED, result.stderr);
  assert.deepEqual(eslintRuns(project), []);
}

function assertLinted(project, result, { file, cwd }) {
  assert.equal(result.status, PASSED, result.stderr);
  const args = ['--max-warnings', '0', '--no-warn-ignored', file];
  assert.deepEqual(eslintRuns(project), [{ cwd, args }]);
}

const skipped = [
  ['a file that is not JavaScript or TypeScript', 'README.md'],
  ['a file outside the project', '../outside.js'],
  ['a file in node_modules', 'node_modules/pkg/index.js'],
  ['an ESLint config', 'eslint.config.mjs'],
  ['a workspace ESLint config', 'apps/web/eslint.config.js'],
  ['a Claude Code hook', '.claude/hooks/some-hook.mjs'],
];

for (const [name, path] of skipped) {
  test(`skips ${name}`, (t) => {
    const project = makeProject(t);
    const file = join(project.root, path);
    if (!existsSync(file)) write(file);
    assertSkipped(project, edit(project, file));
  });
}

test('skips a workspace that has no ESLint config', (t) => {
  const project = makeProject(t);
  const file = join(project.root, 'packages', 'empty', 'index.ts');
  write(join(project.root, 'packages', 'empty', 'package.json'), '{}');
  write(file);
  assertSkipped(project, edit(project, file));
});

for (const extension of ['js', 'jsx', 'mjs', 'cjs', 'ts', 'tsx', 'mts', 'cts']) {
  test(`lints a root-level .${extension} file from the project root`, (t) => {
    const project = makeProject(t);
    const file = join(project.root, 'src', `index.${extension}`);
    write(file);
    assertLinted(project, edit(project, file), { file, cwd: project.root });
  });
}

for (const config of ['eslint.config.mjs', 'eslint.config.js', 'eslint.config.cjs', 'eslint.config.ts']) {
  test(`lints a file of a workspace with ${config} from the workspace directory`, (t) => {
    const project = makeProject(t);
    const workspace = join(project.root, 'apps', 'web');
    const file = join(workspace, 'src', 'index.ts');
    write(join(workspace, 'package.json'), '{}');
    write(join(workspace, config));
    write(file);
    assertLinted(project, edit(project, file), { file, cwd: workspace });
  });
}

for (const path of ['..foo.js', '..dir/index.js']) {
  test(`lints ${path}, whose name only starts with two dots`, (t) => {
    const project = makeProject(t);
    const file = join(project.root, path);
    write(file);
    assertLinted(project, edit(project, file), { file, cwd: project.root });
  });
}

test('resolves a relative path against the project directory', (t) => {
  const project = makeProject(t);
  const file = join(project.root, 'index.js');
  write(file);
  assertLinted(project, edit(project, 'index.js'), { file, cwd: project.root });
});

test('uses the working directory when CLAUDE_PROJECT_DIR is unset', (t) => {
  const project = makeProject(t);
  const file = join(project.root, 'index.js');
  write(file);
  const result = edit(project, file, { env: { CLAUDE_PROJECT_DIR: undefined }, cwd: project.root });
  assertLinted(project, result, { file, cwd: project.root });
});

for (const stream of ['FAKE_ESLINT_STDOUT', 'FAKE_ESLINT_STDERR']) {
  test(`fails with the ESLint output from ${stream}`, (t) => {
    const project = makeProject(t);
    const file = join(project.root, 'index.js');
    write(file);
    const result = edit(project, file, { env: { FAKE_ESLINT_EXIT: '1', [stream]: 'no-unused-vars' } });
    assert.equal(result.status, FAILED);
    assert.match(result.stderr, /no-unused-vars/);
  });
}

test('fails with its own message when ESLint fails without output', (t) => {
  const project = makeProject(t);
  const file = join(project.root, 'index.js');
  write(file);
  const result = edit(project, file, { env: { FAKE_ESLINT_EXIT: '1' } });
  assert.equal(result.status, FAILED);
  assert.match(result.stderr, /eslint could not run/);
});

test('fails when ESLint is not installed', (t) => {
  const project = makeProject(t);
  const file = join(project.root, 'index.js');
  write(file);
  rmSync(join(project.root, 'node_modules'), { recursive: true });
  const result = edit(project, file);
  assert.equal(result.status, FAILED);
  assert.match(result.stderr, /eslint/);
});

const unusable = [
  '',
  'not json',
  '{"tool_input":',
  'null',
  '42',
  '[]',
  '{}',
  '{"tool_input":null}',
  '{"tool_input":{}}',
  '{"tool_input":{"file_path":null}}',
  '{"tool_input":{"file_path":""}}',
  '{"tool_input":{"file_path":42}}',
  '{"tool_input":{"file_path":["index.js"]}}',
];

for (const raw of unusable) {
  test(`fails on unusable input ${JSON.stringify(raw)}`, (t) => {
    const project = makeProject(t);
    const result = runHook(project, raw);
    assert.equal(result.status, FAILED);
    assert.match(result.stderr, /^lint hook: .*not linted/);
    assert.deepEqual(eslintRuns(project), []);
  });
}

test('keeps the raw input out of the error message', (t) => {
  const project = makeProject(t);
  const result = runHook(project, 'SECRET-CONTENT');
  assert.equal(result.status, FAILED);
  assert.doesNotMatch(result.stderr, /SECRET-CONTENT/);
});

// `path` and `target` are relative to the project, and `target` may leave it.
function link(project, path, target) {
  const from = join(project.root, path);
  mkdirSync(dirname(from), { recursive: true });
  symlinkSync(join(project.root, target), from);
  return from;
}

const skippedLinks = [
  ['a symlink to a file outside the project', { path: 'index.js', target: '../outside/index.js' }],
  ['a symlink into the Claude Code hooks', { path: 'index.js', target: '.claude/hooks/index.js' }],
  ['a symlink to a file that is not code', { path: 'index.js', target: 'notes.md' }],
];

for (const [name, { path, target }] of skippedLinks) {
  test(`skips ${name}`, (t) => {
    const project = makeProject(t);
    write(join(project.root, target));
    assertSkipped(project, edit(project, link(project, path, target)));
  });
}

test('skips a file reached through a symlinked directory outside the project', (t) => {
  const project = makeProject(t);
  write(join(project.base, 'outside', 'index.js'));
  const directory = link(project, 'linked', '../outside');
  assertSkipped(project, edit(project, join(directory, 'index.js')));
});

test('lints the target of a symlink that stays inside the project', (t) => {
  const project = makeProject(t);
  const file = join(project.root, 'src', 'index.js');
  write(file);
  assertLinted(project, edit(project, link(project, 'alias', 'src/index.js')), { file, cwd: project.root });
});

test('lints a file when the project directory is itself a symlink', (t) => {
  const project = makeProject(t);
  const file = join(project.root, 'index.js');
  write(file);
  const alias = join(project.base, 'alias');
  symlinkSync(project.root, alias);
  const result = edit(project, join(alias, 'index.js'), { env: { CLAUDE_PROJECT_DIR: alias } });
  assertLinted(project, result, { file, cwd: project.root });
});

function assertUnresolved(project, result, code) {
  assert.equal(result.status, FAILED);
  assert.match(result.stderr, new RegExp(`^lint hook: could not resolve .*${code}.*not linted`));
  assert.deepEqual(eslintRuns(project), []);
}

test('fails on a file that does not exist', (t) => {
  const project = makeProject(t);
  assertUnresolved(project, edit(project, 'missing.js'), 'ENOENT');
});

test('fails on a dangling symlink', (t) => {
  const project = makeProject(t);
  assertUnresolved(project, edit(project, link(project, 'index.js', 'missing.js')), 'ENOENT');
});

test('fails on a symlink loop', (t) => {
  const project = makeProject(t);
  assertUnresolved(project, edit(project, link(project, 'loop.js', 'loop.js')), 'ELOOP');
});

test('fails when the project directory does not exist', (t) => {
  const project = makeProject(t);
  const env = { CLAUDE_PROJECT_DIR: join(project.base, 'missing') };
  assertUnresolved(project, edit(project, 'index.js', { env }), 'ENOENT');
});
