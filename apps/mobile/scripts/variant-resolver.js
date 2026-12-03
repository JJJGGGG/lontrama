// Build variants (docs/build-variants.md): swaps a resolved module for its variant's replacement.
// Pure (no Metro, no env, no fs), so metro.config.js stays thin and the rules are unit-tested.
const path = require('node:path');

// The only files a variant may swap: platform adapters, and one seam file per feature.
const SEAM_PATTERNS = [/^src\/utils\/(?:[\w-]+\/)*[\w.-]+\.tsx?$/, /^src\/features\/[\w-]+\/variant-seam\.ts$/];
const TEST_FILE = /\.test\.tsx?$/;
const PLATFORMS = ['android', 'ios', 'native', 'web'];
const EXTENSIONS = ['ts', 'tsx', 'js', 'jsx'];

const toPosix = (filePath) => filePath.split(path.sep).join('/');

const isSeam = (filePath) => !TEST_FILE.test(filePath) && SEAM_PATTERNS.some((pattern) => pattern.test(filePath));

/** Where the replacement of `real` must live: the same path, under variants/<variant>/ instead of src/. */
const replacementPath = (variant, real) => `variants/${variant}/${real.slice('src/'.length)}`;

/** Metro prefers x.android.ts over x.ts, so a swap of x.ts would silently never match. */
function platformSiblings(real) {
  const base = real.replace(/\.tsx?$/, '');
  return PLATFORMS.flatMap((platform) => EXTENSIONS.map((extension) => `${base}.${platform}.${extension}`));
}

function checkSwap({ variant, real, replacement, fileExists }) {
  const fail = (problem) => {
    throw new Error(`BUILD_VARIANT "${variant}": ${problem}`);
  };
  if (!isSeam(real)) fail(`${real} is not a seam; swaps target src/utils/ files or src/features/<name>/variant-seam.ts.`);
  const expected = replacementPath(variant, real);
  if (replacement !== expected) fail(`the replacement of ${real} must be ${expected}, not ${replacement}.`);
  if (!fileExists(real) || !fileExists(replacement)) fail(`swap ${real} → ${replacement} names a missing file.`);
  const sibling = platformSiblings(real).find(fileExists);
  if (sibling) fail(`${sibling} would bypass the swap of ${real}; swap the platform files or remove them.`);
}

/**
 * Returns `swap(resolution, originModulePath)`, which maps Metro's normal resolution of a request
 * to the variant's replacement file when the resolved path is in the variant's swap table,
 * or null when no variant is set (the production build keeps Metro's resolver untouched).
 * `swaps` maps each variant to { 'src/…': 'variants/<name>/…' }, relative to `projectRoot`;
 * `fileExists` takes such a relative path. An unknown variant or a bad table throws.
 */
function createVariantSwap({ variant, swaps, projectRoot, fileExists }) {
  if (!variant) return null;
  if (!Object.hasOwn(swaps, variant)) {
    const known = Object.keys(swaps).join(', ');
    throw new Error(`Unknown BUILD_VARIANT "${variant}". Known variants: ${known}. Leave it unset for production.`);
  }
  const table = swaps[variant];
  for (const [real, replacement] of Object.entries(table)) checkSwap({ variant, real, replacement, fileExists });
  const relative = (filePath) => toPosix(path.relative(projectRoot, filePath));

  return (resolution, originModulePath) => {
    if (resolution.type !== 'sourceFile') return resolution;
    const real = relative(resolution.filePath);
    if (!Object.hasOwn(table, real)) return resolution;
    const replacement = table[real];
    // The replacement would resolve to itself; only `import type` of the real module is allowed.
    if (relative(originModulePath) === replacement) {
      throw new Error(`${replacement} imports ${real}, the module it replaces. Use import type only.`);
    }
    return { type: 'sourceFile', filePath: path.join(projectRoot, replacement) };
  };
}

module.exports = { createVariantSwap };
