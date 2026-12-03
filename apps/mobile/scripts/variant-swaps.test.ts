import fs from 'node:fs';
import path from 'node:path';
import { createVariantSwap } from './variant-resolver';
import { DEV_ONLY_FEATURES, SWAPS } from './variant-swaps';

const projectRoot = path.join(__dirname, '..');
const fileExists = (relativePath: string) => fs.existsSync(path.join(projectRoot, relativePath));

describe('SWAPS', () => {
  it('defines only the development variant; production is no variant', () => {
    expect(Object.keys(SWAPS)).toEqual(['development']);
  });

  it.each(Object.keys(SWAPS))('%s passes the checks Metro runs at startup', (variant) => {
    expect(() => createVariantSwap({ variant, swaps: SWAPS, projectRoot, fileExists })).not.toThrow();
  });

  it.each(DEV_ONLY_FEATURES)('swaps the seam of the dev-only feature %s in development', (feature) => {
    expect(SWAPS.development).toHaveProperty([`src/features/${feature}/variant-seam.ts`]);
  });
});
