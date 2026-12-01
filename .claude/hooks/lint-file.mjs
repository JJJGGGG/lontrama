// PostToolUse hook: lints the file Claude just edited with the ESLint config of the
// workspace that owns it (nearest package.json), or the root config for root-level files.
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';

const CONFIG_NAMES = ['eslint.config.mjs', 'eslint.config.js', 'eslint.config.cjs', 'eslint.config.ts'];

let input = '';
for await (const chunk of process.stdin) input += chunk;
const projectDir = resolve(process.env.CLAUDE_PROJECT_DIR ?? process.cwd());
const file = resolve(projectDir, JSON.parse(input).tool_input?.file_path ?? '');

if (!/\.(ts|tsx|js|jsx|mjs|cjs)$/.test(file) || !isLintable(file)) process.exit(0);

const ownerDir = findOwnerDir(file);
// A workspace gets its own ESLint config when it gets code. Until then the root config
// ignores its files anyway, so there is nothing to lint.
if (!CONFIG_NAMES.some((name) => existsSync(join(ownerDir, name)))) process.exit(0);

try {
  execFileSync('npx', ['eslint', '--max-warnings', '0', '--no-warn-ignored', file], {
    cwd: ownerDir,
    stdio: 'pipe',
  });
} catch (error) {
  process.stderr.write(`${error.stdout ?? ''}${error.stderr ?? ''}`);
  process.exit(2); // exit code 2 = Claude sees the output and must fix it
}

function isLintable(path) {
  const rel = relative(projectDir, path);
  return !rel.startsWith('..') && !rel.split(sep).includes('node_modules');
}

// ESLint 9 looks for the config in the working directory, so run it from the
// directory of the nearest package.json between the file and the project root.
function findOwnerDir(path) {
  for (let dir = dirname(path); dir !== projectDir; dir = dirname(dir)) {
    if (existsSync(join(dir, 'package.json'))) return dir;
  }
  return projectDir;
}
