// Pure pass/fail logic of the release check (docs/build-variants.md); check-release-bundle.js
// runs the exports. App files are paths relative to the app root, such as 'src/app/index.tsx'.
const MARKER = /__BUILD_VARIANT_[A-Z0-9_]*__/;

/** The files a parsed source map lists. Metro writes either a plain map or one split in sections. */
function mapSources(map) {
  if (map.sections) return map.sections.flatMap((section) => mapSources(section.map));
  return map.sources ?? [];
}

/** The app's own src/ or variants/ path of a source map entry, or null for anything else. */
function appFile(source) {
  if (source.includes('node_modules/')) return null;
  return /(?:^|\/)apps\/mobile\/((?:src|variants)\/.*)$/.exec(source)?.[1] ?? null;
}

const featureFolder = (feature) => `src/features/${feature}/`;
// What production may bundle of a dev-only feature: its public API and its inert seam.
const surface = (feature) => ['index.ts', 'variant-seam.ts'].map((file) => `${featureFolder(feature)}${file}`);

function productionProblems({ files, hasMarker, devOnlyFeatures }) {
  const problems = hasMarker ? ['production: a build variant marker is in the bundle.'] : [];
  const variantFiles = files.filter((file) => file.startsWith('variants/'));
  problems.push(...variantFiles.map((file) => `production: ${file} is in the bundle.`));
  for (const feature of devOnlyFeatures) {
    const allowed = surface(feature);
    const leaked = files.filter((file) => file.startsWith(featureFolder(feature)) && !allowed.includes(file));
    problems.push(...leaked.map((file) => `production: dev-only ${file} is in the bundle.`));
    // Without this, a source map in an unexpected format would pass the checks above.
    const missing = allowed.filter((file) => !files.includes(file));
    problems.push(...missing.map((file) => `production: ${file} is not in the source map, so the check can't trust it.`));
  }
  return problems;
}

function variantProblems({ variant, files, hasMarker, devOnlyFeatures, replacements }) {
  const problems = hasMarker ? [] : [`${variant}: no build variant marker in the bundle.`];
  const missing = replacements.filter((file) => !files.includes(file));
  problems.push(...missing.map((file) => `${variant}: replacement ${file} is not in the bundle.`));
  for (const feature of devOnlyFeatures) {
    const allowed = surface(feature);
    if (!files.some((file) => file.startsWith(featureFolder(feature)) && !allowed.includes(file))) {
      problems.push(`${variant}: no dev-only code of ${featureFolder(feature)} is in the bundle.`);
    }
  }
  return problems;
}

/** `code` holds the bundle files' contents, `sources` the entries of their source maps. */
function bundleProblems({ variant, code, sources, devOnlyFeatures, replacements }) {
  if (code.length === 0 || sources.length === 0) {
    return [`${variant || 'production'}: the export has no bundle or no source map.`];
  }
  const files = sources.map(appFile).filter(Boolean);
  const hasMarker = code.some((content) => MARKER.test(content));
  const check = variant ? variantProblems : productionProblems;
  return check({ variant, files, hasMarker, devOnlyFeatures, replacements });
}

module.exports = { bundleProblems, mapSources };
