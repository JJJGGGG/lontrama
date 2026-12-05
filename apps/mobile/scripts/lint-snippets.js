/* global __dirname */
// Lints in-memory snippets with the app's real ESLint config, for lint-bans.test.ts. Reads
// [{ filePath, code }] on stdin and prints each snippet's restriction messages.
const path = require('node:path');
const fs = require('node:fs');
const { ESLint } = require('eslint');

const RULES = ['no-restricted-syntax', 'no-restricted-imports'];

async function main() {
  const eslint = new ESLint({ cwd: path.join(__dirname, '..') });
  const snippets = JSON.parse(fs.readFileSync(0, 'utf8'));
  const results = await Promise.all(snippets.map(({ code, filePath }) => eslint.lintText(code, { filePath })));
  const messages = results.map(([result]) =>
    result.messages.filter((m) => m.fatal || RULES.includes(m.ruleId)).map((m) => m.message),
  );
  process.stdout.write(JSON.stringify(messages));
}

void main();
