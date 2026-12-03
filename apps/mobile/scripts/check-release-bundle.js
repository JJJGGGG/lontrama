/* global __dirname */
// Release check (docs/build-variants.md): exports the Android bundle of production and of the
// development variant, and fails if dev-only code is in the first or missing from the second.
// The development export proves the check can find what it looks for.
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { bundleProblems, mapSources } = require('./release-bundle-checks');
const { DEV_ONLY_FEATURES, SWAPS } = require('./variant-swaps');

const appRoot = path.join(__dirname, '..');

function exportBundle(variant, outputDir) {
  // No Hermes bytecode, so strings stay searchable; --clear so nothing cached from the other
  // variant is reused. BUILD_VARIANT is always set, so the shell's value never leaks in.
  const args = ['expo', 'export', '--platform', 'android', '--output-dir', outputDir];
  args.push('--no-bytecode', '--source-maps', '--clear');
  // EXPO_NO_TELEMETRY: the check runs in CI and sends nothing to Expo.
  const env = { ...process.env, BUILD_VARIANT: variant, EXPO_NO_TELEMETRY: '1' };
  const result = spawnSync('npx', args, { cwd: appRoot, env, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (result.status !== 0) {
    const output = `${result.stdout}\n${result.stderr}`.trim().split('\n').slice(-30).join('\n');
    throw new Error(`expo export failed for ${variant || 'production'}:\n${result.error ?? output}`);
  }
}

function readExport(outputDir) {
  const files = fs.readdirSync(outputDir, { recursive: true }).map((file) => path.join(outputDir, file));
  const read = (pattern) => files.filter((file) => pattern.test(file)).map((file) => fs.readFileSync(file, 'utf8'));
  return {
    code: read(/\.js$/),
    sources: read(/\.js\.map$/).flatMap((map) => mapSources(JSON.parse(map))),
  };
}

function checkVariant(variant) {
  const outputDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lontrama-bundle-'));
  try {
    exportBundle(variant, outputDir);
    const replacements = variant ? Object.values(SWAPS[variant]) : [];
    return bundleProblems({ variant, ...readExport(outputDir), devOnlyFeatures: DEV_ONLY_FEATURES, replacements });
  } finally {
    fs.rmSync(outputDir, { recursive: true, force: true });
  }
}

const problems = ['', ...Object.keys(SWAPS)].flatMap(checkVariant);
if (problems.length > 0) {
  console.error(`Release check failed:\n${problems.join('\n')}`);
  process.exit(1);
}
console.log('Release check passed: dev-only code is in the development bundle and not in production.');
