// Build variants (docs/build-variants.md): per variant, real file → replacement, relative to the
// app root. Read by metro.config.js; variant-swaps.test.ts checks every entry.
const SWAPS = {
  development: {
    'src/features/showcase/variant-seam.ts': 'variants/development/features/showcase/variant-seam.ts',
  },
};

module.exports = { SWAPS };
