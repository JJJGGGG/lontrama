import { createVariantSwap } from './variant-resolver';

const projectRoot = '/project';
const real = 'src/features/demo/variant-seam.ts';
const replacement = 'variants/development/features/demo/variant-seam.ts';
const table = { [real]: replacement };
const isPlatformFile = (path: string) => /\.(android|ios|native|web)\./.test(path);
const fileExists = (path: string) => !isPlatformFile(path);
const sourceFile = (filePath: string) => ({ type: 'sourceFile', filePath });
const origin = '/project/src/features/demo/index.ts';

const create = (variant: string | undefined, swaps: Record<string, string> = table, exists: (path: string) => boolean = fileExists) =>
  createVariantSwap({ variant, swaps: { development: swaps }, projectRoot, fileExists: exists });

function developmentSwap() {
  const swap = create('development');
  if (!swap) throw new Error('expected a swap for development');
  return swap;
}

describe('createVariantSwap', () => {
  it('swaps a resolved file that is in the variant table', () => {
    expect(developmentSwap()(sourceFile(`/project/${real}`), origin)).toEqual(sourceFile(`/project/${replacement}`));
  });

  it('leaves files outside the table and non-source resolutions unchanged', () => {
    const swap = developmentSwap();
    const other = sourceFile('/project/src/features/demo/model.ts');
    const asset = { type: 'assetFiles', filePaths: [`/project/${real}`] };
    expect(swap(other, origin)).toBe(other);
    expect(swap(asset, origin)).toBe(asset);
  });

  it('returns null when no variant is set, so production keeps the Metro resolver', () => {
    for (const variant of [undefined, '']) expect(create(variant)).toBeNull();
  });

  it.each(['production', 'nope', 'constructor'])('throws on the unknown variant %s', (variant) => {
    expect(() => create(variant)).toThrow(`Unknown BUILD_VARIANT "${variant}"`);
  });

  it('throws when a replacement imports the module it replaces', () => {
    expect(() => developmentSwap()(sourceFile(`/project/${real}`), `/project/${replacement}`)).toThrow(
      `${replacement} imports ${real}, the module it replaces`,
    );
  });
});

describe('swap table guards', () => {
  const swapOf = (target: string) => ({ [target]: target.replace(/^src\//, 'variants/development/') });

  it.each(['src/utils/clock.ts', 'src/utils/llama/request-log.tsx', 'src/features/demo/variant-seam.ts'])(
    'allows the seam %s',
    (target) => {
      expect(() => create('development', swapOf(target))).not.toThrow();
    },
  );

  it.each([
    'src/features/demo/index.ts',
    'src/features/demo/variant-seam.tsx',
    'src/features/demo/components/variant-seam.ts',
    'src/features/variant-seam.ts',
    'src/app/index.tsx',
    'src/utils/clock.test.ts',
    'src/utils/../app/index.ts',
    'src/utils/data.json',
  ])('rejects the swap target %s', (target) => {
    expect(() => create('development', swapOf(target))).toThrow(`${target} is not a seam`);
  });

  it.each(['variants/other/features/demo/variant-seam.ts', 'variants/development/variant-seam.ts', 'src/features/demo/model.ts'])(
    'rejects the replacement %s, which does not mirror its target',
    (wrong) => {
      expect(() => create('development', { [real]: wrong })).toThrow(`the replacement of ${real} must be ${replacement}`);
    },
  );

  it.each([real, replacement])('rejects a swap when %s is missing', (missing) => {
    expect(() => create('development', table, (path) => fileExists(path) && path !== missing)).toThrow('names a missing file');
  });

  it.each(['variant-seam.android.ts', 'variant-seam.ios.tsx', 'variant-seam.native.js'])(
    'rejects a swap that %s would bypass',
    (name) => {
      const sibling = `src/features/demo/${name}`;
      expect(() => create('development', table, (path) => fileExists(path) || path === sibling)).toThrow(`${sibling} would bypass`);
    },
  );
});
