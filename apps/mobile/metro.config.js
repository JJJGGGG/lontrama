const fs = require('node:fs');
const path = require('node:path');
const { parseEnv } = require('node:util');
const { getDefaultConfig } = require('expo/metro-config');
const { createVariantSwap } = require('./scripts/variant-resolver');
const { SWAPS } = require('./scripts/variant-swaps');

// The repo keeps one .env at the root. Expo reads only apps/mobile/.env, so copy the
// EXPO_PUBLIC_* entries of the root file into process.env before Metro inlines them. Nothing else
// from that file (database credentials, ...) reaches the app process. A variable already set in
// the shell wins.
const rootEnvPath = path.resolve(__dirname, '../../.env');
if (fs.existsSync(rootEnvPath)) {
  for (const [key, value] of Object.entries(parseEnv(fs.readFileSync(rootEnvPath, 'utf8')))) {
    if (key.startsWith('EXPO_PUBLIC_') && process.env[key] === undefined) process.env[key] = value;
  }
}

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// Build variants (docs/build-variants.md); the swap table is in scripts/variant-swaps.js.
// BUILD_VARIANT comes from the npm scripts or the shell, never from the root .env.
const swap = createVariantSwap({
  variant: process.env.BUILD_VARIANT,
  swaps: SWAPS,
  projectRoot: __dirname,
  fileExists: (relativePath) => fs.existsSync(path.join(__dirname, relativePath)),
});
// Without a variant the resolver is left untouched, so production is plain Metro.
if (swap) {
  config.resolver.resolveRequest = (context, moduleName, platform) =>
    swap(context.resolveRequest(context, moduleName, platform), context.originModulePath);
}

module.exports = config;
