const fs = require('node:fs');
const path = require('node:path');
const { parseEnv } = require('node:util');
const { getDefaultConfig } = require('expo/metro-config');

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
module.exports = getDefaultConfig(__dirname);
