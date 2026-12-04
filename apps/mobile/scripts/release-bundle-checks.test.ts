import { bundleProblems, mapSources } from './release-bundle-checks';

const devOnlyFeatures = ['showcase'];
const replacement = 'variants/development/features/showcase/variant-seam.ts';
const inApp = (file: string) => `/apps/mobile/${file}`;
const seam = ['src/features/showcase/index.ts', 'src/features/showcase/variant-seam.ts'].map(inApp);
const placeholder = inApp('src/features/showcase/components/showcase-placeholder.tsx');
const library = '/node_modules/some-lib/apps/mobile/src/features/showcase/x.js';
const workspacePackage = '/packages/contracts/src/features/showcase/x.ts';
const marker = 'const id="__BUILD_VARIANT_DEVELOPMENT__"';

const check = (variant: string, code: string[], sources: string[]) =>
  bundleProblems({ variant, code, sources, devOnlyFeatures, replacements: [replacement] });

describe('mapSources', () => {
  it('lists the files of a plain map and of a sectioned one', () => {
    expect(mapSources({ sources: ['a', 'b'] })).toEqual(['a', 'b']);
    expect(mapSources({ sections: [{ map: { sources: ['a'] } }, { map: { sections: [{ map: { sources: ['b'] } }] } }] })).toEqual(['a', 'b']);
  });

  it('lists nothing for a map in another format, so the check fails', () => {
    expect(mapSources({})).toEqual([]);
  });
});

describe('production bundle', () => {
  it('passes with only the inert seam, ignoring libraries and workspace packages', () => {
    expect(check('', ['clean'], [...seam, library, workspacePackage])).toEqual([]);
  });

  it('fails when the marker is in it', () => {
    expect(check('', [marker], seam)).toEqual(['production: a build variant marker is in the bundle.']);
  });

  it.each([placeholder, inApp(replacement)])('fails when %s is in it, even without a marker', (leak) => {
    expect(check('', ['clean'], [...seam, leak])).toEqual([expect.stringContaining('is in the bundle')]);
  });

  it('fails when the source map does not list the seam', () => {
    expect(check('', ['clean'], [library])).toHaveLength(2);
  });

  it.each([
    [[], seam],
    [['clean'], []],
  ])('fails without a bundle or a source map', (code, sources) => {
    expect(check('', code, sources)).toEqual(['production: the export has no bundle or no source map.']);
  });
});

describe('development bundle', () => {
  it('passes with the marker, the replacement and the dev-only code', () => {
    expect(check('development', [marker], [seam[0]!, inApp(replacement), placeholder])).toEqual([]);
  });

  it('fails when the swap did not happen', () => {
    expect(check('development', ['clean'], seam)).toEqual([
      'development: no build variant marker in the bundle.',
      `development: replacement ${replacement} is not in the bundle.`,
      'development: no dev-only code of src/features/showcase/ is in the bundle.',
    ]);
  });
});
