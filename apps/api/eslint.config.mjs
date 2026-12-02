// Layering for the API:
// - boundaries: which folders and modules may import which;
// - no-restricted-imports per file kind: the direction inside a module (controller -> service -> repository).
// Flat config replaces a rule's options per file block, so every block lists all its patterns.
import { defineConfig } from 'eslint/config';
import boundaries from 'eslint-plugin-boundaries';
import base, { dynamicLibsodiumImportBan, libsodiumBan } from '../../eslint.config.base.mjs';

const ban = (group, message) => ({ group, message });
const restrict = (...patterns) => ({
  'no-restricted-imports': ['error', { patterns: [libsodiumBan, ...patterns] }],
});
// Type-only imports pass, so a service can name its repository interface.
const restrictValues = (...patterns) => ({
  '@typescript-eslint/no-restricted-imports': [
    'error',
    { patterns: patterns.map((pattern) => ({ ...pattern, allowTypeImports: true })) },
  ],
});

const DB_ONLY_IN_REPOSITORY = 'Only a repository file imports the db client or drizzle-orm.';
const LAMBDA_ONLY_IN_LAMBDA_TS = 'Only src/lambda.ts imports Lambda packages.';
const drizzle = ['drizzle-orm', 'drizzle-orm/*', 'pg', 'pg/*', '@aws-sdk/client-rds-data'];
const dbFolder = ['**/db', '**/db/**'];
const lambdaPackages = [
  '@codegenie/*',
  '@vendia/*',
  '@aws-lambda-powertools/*',
  'aws-lambda',
  'aws-serverless-express',
  'serverless-http',
];

const noDriver = ban(drizzle, DB_ONLY_IN_REPOSITORY);
const noDbFolder = ban(dbFolder, DB_ONLY_IN_REPOSITORY);
const noLambda = ban(lambdaPackages, LAMBDA_ONLY_IN_LAMBDA_TS);

// Folders by type.
const elements = [
  { type: 'module', pattern: 'src/modules/*', capture: ['module'] },
  { type: 'db', pattern: 'src/db' },
  { type: 'common', pattern: 'src/common' },
  { type: 'config', pattern: 'src/config' },
];
// Single files belong to no folder element.
const files = [{ pattern: 'src/{main,lambda,app,app.module}.ts', category: 'entry' }];

const ofType = (...types) => types.map((type) => ({ element: { type } }));
const entry = { file: { categories: 'entry' } };
const policy = (from, allow) => ({ from, allow: { to: allow } });

// Who may import whom. Anything not listed is an error.
const policies = [
  // config imports nothing from the app, so it has no policy of its own.
  policy(ofType('db', 'common'), ofType('config')),
  policy(ofType('module'), ofType('config', 'common', 'db')),
  policy([entry], [...ofType('module', 'config', 'common', 'db'), entry]),
  // Last, so it overrides the allows above: other modules are reached only through index.ts.
  {
    disallow: { to: { element: { type: 'module', fileInternalPath: '!index.ts' } } },
    message: 'Import {{ to.element.captured.module }} through its index.ts.',
  },
];

// Without emitted decorator metadata, a constructor parameter with no @Inject is not an error at
// startup: Nest builds the class with `undefined` and it breaks on first use.
const NEEDS_INJECT = {
  selector:
    "ClassDeclaration[decorators.length>0] MethodDefinition[kind='constructor'] > FunctionExpression > :matches(Identifier, TSParameterProperty, AssignmentPattern):not(:has(Decorator[expression.callee.name='Inject']))",
  message: 'Every constructor parameter of a Nest class needs an explicit @Inject(TOKEN).',
};

const inModule = (suffix) => `src/modules/*/*.${suffix}.ts`;

export default defineConfig(
  ...base,

  {
    files: ['src/**/*.ts'],
    plugins: { boundaries },
    settings: {
      // Without this, extensionless imports of .ts files stay unresolved and boundaries skips them.
      'import/resolver': { node: { extensions: ['.ts', '.js', '.json'] } },
      'boundaries/include': ['src/**/*'],
      'boundaries/elements': elements,
      'boundaries/files': files,
    },
    rules: {
      'boundaries/dependencies': ['error', { default: 'disallow', policies }],
      // A file outside every element and file descriptor is outside the architecture.
      'boundaries/no-unknown-files': 'error',
      ...restrict(noDriver, noLambda),
      // Flat config replaces the base entry, so the libsodium selector is repeated.
      'no-restricted-syntax': ['error', dynamicLibsodiumImportBan, NEEDS_INJECT],
    },
  },

  // The db client and schema may use the drivers; the entry that adapts Lambda may use Lambda packages.
  { files: ['src/db/**/*.ts'], rules: restrict(noLambda) },
  { files: ['src/lambda.ts'], rules: restrict(noDriver) },

  // Inside a module: one block per file kind, with disjoint files.
  {
    files: [inModule('model')],
    rules: restrict(
      noDriver,
      noDbFolder,
      noLambda,
      ban(['@nestjs/*', 'express', './*.{controller,service,repository,module,tokens}'], 'A model is pure: types and functions only.'),
    ),
  },
  {
    files: [inModule('controller')],
    rules: restrict(
      noDriver,
      noDbFolder,
      noLambda,
      ban(['./*.repository', './*.repository.fake', './*.module'], 'A controller is HTTP only: call the service.'),
    ),
  },
  {
    files: [inModule('service')],
    rules: {
      ...restrict(
        noDriver,
        noDbFolder,
        noLambda,
        ban(['./*.controller', './*.module', './*.repository.fake'], 'A service holds business rules only.'),
      ),
      ...restrictValues(ban(['./*.repository'], 'A service imports its repository interface with `import type` only.')),
    },
  },
  {
    files: [inModule('repository')],
    rules: restrict(
      noLambda,
      ban(['./*.controller', './*.service', './*.module', './*.repository.fake'], 'A repository only maps between the db and models.'),
    ),
  },
  {
    files: [inModule('repository.fake')],
    rules: {
      ...restrict(noDriver, noDbFolder, noLambda),
      ...restrictValues(ban(['./*.repository'], 'The fake imports the repository interface with `import type` only.')),
    },
  },
  // The module file wires the classes together, so it may import the db module but not a driver.
  { files: [inModule('module')], rules: restrict(noDriver, noLambda) },

  { ignores: ['dist/**', 'eslint.config.mjs'] },
);
