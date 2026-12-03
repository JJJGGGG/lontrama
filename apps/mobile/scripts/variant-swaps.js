// Build variants (docs/build-variants.md): per variant, real file → replacement, relative to the
// app root. Read by metro.config.js; variant-swaps.test.ts checks every entry.
const SWAPS = {
  development: {
    'src/features/showcase/variant-seam.ts': 'variants/development/features/showcase/variant-seam.ts',
  },
};

// Features whose code must never reach production. Production may bundle only their index.ts and
// variant-seam.ts; check-release-bundle.js verifies it.
const DEV_ONLY_FEATURES = ['showcase'];

module.exports = { DEV_ONLY_FEATURES, SWAPS };
