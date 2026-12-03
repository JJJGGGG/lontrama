// PostToolUse hook: lints the file Claude just edited with the ESLint config of the
// workspace that owns it (nearest package.json), or the root config for root-level files.
import { execFileSync } from 'node:child_process';
import { existsSync, realpathSync } from 'node:fs';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';

const CONFIG_NAMES = ['eslint.config.mjs', 'eslint.config.js', 'eslint.config.cjs', 'eslint.config.ts'];

let input = '';
for await (const chunk of process.stdin) input += chunk;
// Both are real paths, so a symlink is judged by what it points to.
const projectDir = toRealPath(process.env.CLAUDE_PROJECT_DIR ?? process.cwd());
const file = toRealPath(resolve(projectDir, readFilePath(input)));

if (!/\.(c|m)?(t|j)sx?$/.test(file) || !isLintable(file)) process.exit(0);

const ownerDir = findOwnerDir(file);
// A workspace gets its own ESLint config when it gets code. Until then the root config
// ignores its files anyway, so there is nothing to lint.
if (!CONFIG_NAMES.some((name) => existsSync(join(ownerDir, name)))) process.exit(0);

try {
  // --no: never download eslint from the registry if the workspace lacks it.
  execFileSync('npx', ['--no', '--', 'eslint', '--max-warnings', '0', '--no-warn-ignored', file], {
    cwd: ownerDir,
    stdio: 'pipe',
  });
} catch (error) {
  const output = `${error.stdout ?? ''}${error.stderr ?? ''}`;
  fail(output || `eslint could not run: ${error.message}\n`);
}

// An edit that can't be checked is reported, never let through silently. The message
// leaves out the raw input, which holds the contents of the edited file.
function readFilePath(raw) {
  let path;
  try {
    path = JSON.parse(raw)?.tool_input?.file_path;
  } catch {
    // not JSON: reported below
  }
  if (typeof path !== 'string' || path === '') {
    fail('lint hook: expected JSON with a non-empty string tool_input.file_path on stdin; the edit was not linted.\n');
  }
  return path;
}

function toRealPath(path) {
  try {
    return realpathSync(path);
  } catch (error) {
    return fail(`lint hook: could not resolve ${path} (${error.code}); the edit was not linted.\n`);
  }
}

function fail(message) {
  process.stderr.write(message);
  process.exit(2); // exit code 2 = Claude sees the message and must act on it
}

// Linting runs the ESLint config, and the config can import any file. Skip the config
// and the hooks themselves, so the edit that changes them doesn't execute them at once.
// Later edits to other files still run the current config and hooks, so review changes
// to these files before continuing.
function isLintable(path) {
  const rel = relative(projectDir, path);
  const parts = rel.split(sep);
  if (rel.startsWith('..') || parts.includes('node_modules')) return false;
  if (/^eslint\.config\./.test(basename(path))) return false;
  return !rel.startsWith(join('.claude', 'hooks') + sep);
}

// ESLint 9 looks for the config in the working directory, so run it from the
// directory of the nearest package.json between the file and the project root.
function findOwnerDir(path) {
  for (let dir = dirname(path); dir !== projectDir; dir = dirname(dir)) {
    if (existsSync(join(dir, 'package.json'))) return dir;
  }
  return projectDir;
}
