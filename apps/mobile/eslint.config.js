/* global __dirname */
// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const boundaries = require('eslint-plugin-boundaries');
const { SWAPS } = require('./scripts/variant-swaps');

// Import patterns for no-restricted-imports, each in relative and `@/` alias form.
const apiAccess = ['**/api/*', '@/api/*'];
const componentFiles = ['@/components/**', '@/features/*/components/**', '**/src/components/**', '**/src/features/*/components/**'];
const reactAndNative = [
  'react',
  'react-native',
  'react-native-*',
  '@react-native-*/*',
  'expo',
  'expo-*',
  '@expo/*',
  '@tanstack/*',
];
const appHooks = ['**/hooks/*', '@/hooks/*'];
const i18n = ['**/i18n', '**/i18n/*', '@/i18n', '@/i18n/*'];
const testHelpers = ['**/test/*', '@/test/*'];
const platformAdapters = '^(\\.\\.?/|@/)(.*/)?utils/';
// A file of the same feature, seen from the feature root
const sibling = (...files) => files.flatMap((file) => [`./${file}`, `@/features/*/${file}`]);
// A file of the same feature, seen from components/ at any depth
const fromComponents = (...files) => `^((\\.\\./)+|@/features/[^/]+/)(${files.join('|')})$`;

const ban = (group, message) => ({ group, message });
const banRegex = (regex, message) => ({ regex, message });

// Only packages/crypto imports libsodium (.claude/rules/security.md). Flat config replaces a rule's
// options per file instead of merging them, so `restrict` repeats this ban in every block.
const LIBSODIUM_MESSAGE = 'Only packages/crypto may import libsodium; call @lontrama/crypto instead.';
const libsodiumBan = ban(['libsodium*', 'react-native-libsodium'], LIBSODIUM_MESSAGE);
// no-restricted-imports does not see dynamic import().
const dynamicLibsodiumImportBan = {
  selector: 'ImportExpression[source.value=/libsodium/]',
  message: LIBSODIUM_MESSAGE,
};
// Tests turn no-require-imports off, so a require() call needs its own ban.
const requireLibsodiumBan = {
  selector: "CallExpression[callee.name='require'][arguments.0.value=/libsodium/]",
  message: LIBSODIUM_MESSAGE,
};
const restrict = (...patterns) => ({
  'no-restricted-imports': ['error', { patterns: [libsodiumBan, ...patterns] }],
});

const API_ONLY_IN_REPOSITORY = 'Only repository.ts imports api/.';
const TEST_HELPERS_ONLY_IN_TESTS = 'Test helpers are only for tests and repository.fake.ts.';
const COMPONENT_TESTS_NEXT_TO_COMPONENT =
  'Component tests live next to the component; __tests__/ is for screen-level flows that render routes.';
const noApi = ban(apiAccess, API_ONLY_IN_REPOSITORY);
const noTestHelpers = ban(testHelpers, TEST_HELPERS_ONLY_IN_TESTS);
const tests = ['**/*.test.ts', '**/*.test.tsx'];

// Build variants (docs/build-variants.md)
const SEAM_TYPES_ONLY = 'variant-seam.ts is the inert production version: type imports only.';
const VARIANT_IMPORTS = 'Variants import only types from src/, plus values from the folder of the feature they swap.';
const swappedFeatures = [
  ...new Set(
    Object.values(SWAPS)
      .flatMap((table) => Object.keys(table))
      .flatMap((real) => real.match(/^src\/features\/([^/]+)\//)?.[1] ?? []),
  ),
];
const typeImportsOnly = (regex, message) => ({
  '@typescript-eslint/no-restricted-imports': ['error', { patterns: [{ regex, message, allowTypeImports: true }] }],
});
const DYNAMIC_IMPORT = "ImportExpression, CallExpression[callee.name='require']";
const SRC_IMPORT = '^(@/|(\\.\\./)+src/)';
const variantReadBan = {
  selector: "Identifier[name='BUILD_VARIANT'], Literal[value='BUILD_VARIANT']",
  message: 'src/ never reads BUILD_VARIANT; variant behavior lives in variants/.',
};
// Flat config replaces no-restricted-syntax per file, so every block repeats the libsodium bans.
const restrictSyntax = (...selectors) => ({
  'no-restricted-syntax': ['error', dynamicLibsodiumImportBan, requireLibsodiumBan, ...selectors],
});

// Folders by type. First match wins, so specific paths come first.
const elements = [
  { type: 'app', pattern: 'src/app' },
  { type: 'feature', pattern: 'src/features/*', capture: ['feature'] },
  { type: 'domain', pattern: 'src/domain' },
  { type: 'ui', pattern: 'src/components/ui' },
  { type: 'providers', pattern: 'src/hooks' },
  { type: 'api', pattern: 'src/api' },
  { type: 'utils', pattern: 'src/utils' },
  { type: 'test', pattern: 'src/test' },
  { type: 'support', pattern: 'src/theme' },
  { type: 'i18n', pattern: 'src/i18n' },
  { type: 'support', pattern: 'src/config' },
];

const ofType = (...types) => types.map((t) => ({ element: { type: t } }));
// i18n is allowed wherever support is
const supportTypes = ['support', 'i18n'];
const sharedForFeatures = ofType('api', 'ui', 'providers', 'utils', ...supportTypes, 'test');
const policy = (from, allow) => ({ from, allow: { to: allow } });

// Who may import whom. Anything not listed is an error.
const policies = [
  // domain/ is the shared kernel: every element may import it
  policy(ofType(...new Set(elements.map((e) => e.type))), ofType('domain')),
  policy(ofType('app'), ofType('feature', 'ui', 'providers', 'utils', ...supportTypes)),
  policy(ofType('feature'), sharedForFeatures),
  policy(ofType('ui'), ofType(...supportTypes)),
  policy(ofType('providers'), ofType('api', ...supportTypes, 'utils')),
  policy(ofType('api'), ofType(...supportTypes, 'utils')),
  policy(ofType('utils'), ofType(...supportTypes)),
  policy(ofType('test'), ofType('api', 'providers', 'feature')),
  policy(ofType('support'), ofType('support')), // theme and config stay strict: no i18n
  policy(ofType('i18n'), ofType(...supportTypes, 'providers', 'utils')),
  // Last, so it overrides the allows above: other folders reach a feature only through index.ts,
  // or model.ts for pure code that can't load React Native
  {
    disallow: { to: { element: { type: 'feature', fileInternalPath: '!{index,model}.ts' } } },
    message: 'Import {{ to.element.captured.feature }} through its index.ts (or model.ts for pure code).',
  },
];

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'android/*', 'ios/*', '.expo/*'],
  },

  // No libsodium outside packages/crypto, wherever no block below sets its own patterns
  {
    files: ['**/*.{ts,tsx}'],
    rules: { ...restrict(), ...restrictSyntax() },
  },

  // Size and complexity: strict for logic (complexity 8, 40 lines per function)
  {
    files: ['src/**/*.{ts,tsx}', 'variants/**/*.{ts,tsx}'],
    rules: {
      complexity: ['error', 8],
      'max-depth': ['error', 3],
      'max-params': ['error', 4],
      'max-lines-per-function': ['error', { max: 40, skipBlankLines: true, skipComments: true }],
    },
  },

  // Screens and components: JSX inflates both numbers
  {
    files: ['src/app/**/*.tsx', 'src/components/**/*.tsx', 'src/features/*/components/**/*.tsx', 'variants/**/*.tsx'],
    rules: {
      complexity: ['error', 12],
      'max-lines-per-function': ['error', { max: 100, skipBlankLines: true, skipComments: true }],
    },
  },

  // Route files declare one component: the default-exported screen or layout (.claude/rules/mobile-architecture.md)
  {
    files: ['src/app/**/*.tsx'],
    rules: { 'react/no-multi-comp': 'error' },
  },

  // Between folders
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: tests, // tests wire real providers and fakes from any layer
    plugins: { boundaries },
    settings: {
      'import/resolver': { typescript: { alwaysTryTypes: true } },
      'boundaries/include': ['src/**/*'],
      'boundaries/elements': elements,
    },
    rules: {
      'boundaries/dependencies': ['error', { default: 'disallow', policies }],
      // A file outside every element is outside the architecture.
      'boundaries/no-unknown-files': 'error',
    },
  },

  // Everything outside a feature, except api/ itself and the client provider, never reaches the API client
  {
    files: ['src/{app,components,hooks,domain,utils,theme,i18n,config}/**/*.{ts,tsx}'],
    ignores: [...tests, 'src/hooks/api-client.tsx'],
    rules: restrict(noApi),
  },

  // Inside a feature: one block per file kind, with disjoint files
  {
    files: ['src/features/*/model.ts', 'src/domain/**/*.ts'],
    ignores: tests,
    rules: restrict(
      noApi,
      noTestHelpers,
      ban(
        [...reactAndNative, ...appHooks, ...i18n, ...sibling('repository', 'service', 'hooks', 'components/*')],
        'model.ts and domain/ are pure: types and functions only.',
      ),
      banRegex(platformAdapters, 'model.ts and domain/ are pure: no platform adapters.'),
    ),
  },
  {
    files: ['src/features/*/repository.ts'],
    rules: restrict(
      noTestHelpers,
      ban(
        [...reactAndNative, ...appHooks, ...sibling('service', 'hooks', 'components/*')],
        'repository.ts only talks to the API client and returns models.',
      ),
    ),
  },
  {
    files: ['src/features/*/repository.fake.ts'],
    rules: restrict(noApi),
  },
  {
    files: ['src/features/*/service.ts'],
    rules: {
      ...restrict(
        noApi,
        noTestHelpers,
        ban(
          [...reactAndNative, ...appHooks, ...sibling('hooks', 'components/*')],
          'service.ts gets data through repositories passed in as parameters.',
        ),
      ),
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: sibling('repository'),
              allowTypeImports: true,
              message: 'Import the repository interface with import type.',
            },
          ],
        },
      ],
    },
  },
  {
    // hooks.ts builds the feature's service from its repository (there is no services container)
    files: ['src/features/*/hooks.ts'],
    rules: restrict(noApi, noTestHelpers, ban(sibling('components/*'), 'hooks.ts does not import components.')),
  },
  {
    files: ['src/features/*/components/**'],
    ignores: tests,
    rules: restrict(
      noApi,
      noTestHelpers,
      banRegex(fromComponents('repository', 'service'), 'Components get data through the feature hooks.'),
      ban(['@tanstack/*'], 'Components get data through the feature hooks.'),
    ),
  },
  {
    // Any other feature file, such as index.ts or a helper
    files: ['src/features/**/*.{ts,tsx}'],
    ignores: [
      ...tests,
      'src/features/*/model.ts',
      'src/features/*/repository.ts',
      'src/features/*/repository.fake.ts',
      'src/features/*/service.ts',
      'src/features/*/hooks.ts',
      'src/features/*/components/**',
    ],
    rules: restrict(noApi, noTestHelpers),
  },

  // Build variants: src/ never knows they exist
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'import/no-restricted-paths': [
        'error',
        { basePath: __dirname, zones: [{ target: './src', from: './variants', message: 'src/ never imports a variant.' }] },
      ],
      ...restrictSyntax(variantReadBan),
    },
  },
  {
    files: ['src/features/*/variant-seam.ts'],
    rules: {
      ...typeImportsOnly('.', SEAM_TYPES_ONLY),
      ...restrictSyntax(variantReadBan, { selector: DYNAMIC_IMPORT, message: SEAM_TYPES_ONLY }),
    },
  },
  {
    files: ['variants/**/*.{ts,tsx}'],
    rules: typeImportsOnly(SRC_IMPORT, VARIANT_IMPORTS),
  },
  {
    // The import rule above sees only static imports
    files: ['variants/**/*.{ts,tsx}'],
    ignores: tests,
    rules: restrictSyntax({ selector: DYNAMIC_IMPORT, message: 'Variants use static imports only, so lint can check them.' }),
  },
  ...swappedFeatures.map((name) => ({
    files: [`variants/*/features/${name}/**/*.{ts,tsx}`],
    rules: typeImportsOnly(`${SRC_IMPORT}(?!features/${name}/(?!(index|variant-seam)$))`, VARIANT_IMPORTS),
  })),

  // Screen-level flow tests render routes; component tests live next to the component.
  // jest.mock() and jest.requireActual() are calls, not imports, so they stay allowed.
  {
    files: ['__tests__/**'],
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: componentFiles,
              allowTypeImports: true,
              message: COMPONENT_TESTS_NEXT_TO_COMPONENT,
            },
          ],
        },
      ],
    },
  },

  // Tests
  {
    // jest.mock factories and per-test module isolation need require().
    files: ['**/*.test.ts', '**/*.test.tsx'],
    rules: {
      '@typescript-eslint/no-require-imports': 'off',
      'import/first': 'off',
      'max-lines-per-function': 'off', // long describe blocks are fine
    },
  },
]);
