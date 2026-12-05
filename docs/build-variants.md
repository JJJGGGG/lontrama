# Build variants

A build variant swaps a few of the mobile app's files at bundle time, so that dev-only code never reaches the release bundle. The rules for when to use one are in `.claude/rules/build-variants.md`. Commands are in fish and run from the repo root.

| Variant | `BUILD_VARIANT` | What differs |
| --- | --- | --- |
| Production | unset or empty | Nothing is swapped; Metro's resolver is untouched. |
| Development | `development` | The showcase seam adds a button on the home screen that opens the component showcase (`lontrama://showcase`). |

Any other value, `production` included, fails the build.

## Running and building

Variants are JavaScript only, so one installed development build runs both, with no native rebuild. Stop a Metro server that is already running before you switch: it keeps the variant it started with.

| Task | Command |
| --- | --- |
| Metro, development | `npm run start:dev -w @lontrama/mobile` |
| Metro, production | `npm start -w @lontrama/mobile` |
| Install the debug build, then Metro in development | `npm run android:dev -w @lontrama/mobile` |
| Install the debug build, then Metro in production | `npm run android -w @lontrama/mobile` |
| Release build, production | `npm run android -w @lontrama/mobile -- --variant release` |
| Release build, development | `npm run android:dev -w @lontrama/mobile -- --variant release` |

- `start`, `android` and `ios` set `BUILD_VARIANT` to empty, so a value exported in your shell doesn't turn them into development.
- `start:dev` clears the Metro cache. If a production server shows development code, restart it with `npm start -w @lontrama/mobile -- --clear`.
- Running Expo directly inherits the shell's value. To choose it for one command: `env BUILD_VARIANT=development npx expo start --clear` (from `apps/mobile`).
- `--variant release` is Android's build type and is unrelated to `BUILD_VARIANT`. A release build needs an `https:` API URL (`apps/mobile/CLAUDE.md`).

**Release builds after switching variants:** Gradle may reuse the JavaScript bundle of the previous release build, because it may not see `BUILD_VARIANT` as a change. This has not been tested. Until it is, delete the app's build output before a release build that follows one of the other variant:

```fish
rm -rf apps/mobile/android/app/build
```

## Release check

```fish
npm run check:release -w @lontrama/mobile
```

It exports the Android bundle twice (production and development, each with a cleared cache, no Hermes bytecode and source maps) and checks:

| Bundle | Passes when |
| --- | --- |
| Production | No `__BUILD_VARIANT_…__` marker, nothing from `variants/`, and only `index.ts` and `variant-seam.ts` from each dev-only feature. |
| Development | The marker, every replacement file and the dev-only code are there. This proves the check can find what it looks for. |

CI runs it in the `checks` job. It covers Android only (add iOS before an iOS release), and it checks an export, not a built APK.

## How the swap works

- `apps/mobile/scripts/variant-swaps.js` holds `SWAPS` (per variant: real file → replacement) and `DEV_ONLY_FEATURES`.
- `metro.config.js` passes them to `scripts/variant-resolver.js`, which lets Metro resolve each import normally and then replaces the resolved file path. `@/` and relative imports are both covered.
- `BUILD_VARIANT` comes from the npm scripts or the shell, never from the root `.env`.
- Type-checking covers `variants/`. Jest never applies a variant, so tests of `src/` see production.

## Seams

| Rule | Enforced by |
| --- | --- |
| A swap targets a file in `src/utils/` or `src/features/<name>/variant-seam.ts`, never a test | Resolver |
| The replacement of `src/X` is `variants/<variant>/X` | Resolver |
| No `.android`, `.ios`, `.native` or `.web` sibling of a target, which Metro would pick instead | Resolver |
| A replacement doesn't value-import the file it replaces (`import type` is fine) | Resolver |
| `variant-seam.ts` has type imports only | Lint |
| `src/` doesn't import `variants/` or read `BUILD_VARIANT` | Lint |
| `variants/` imports types from `src/`, and values only from the folder of a feature it swaps (not its `index.ts` or seam); no dynamic `import()` or `require` | Lint |

### Adding dev-only code in a feature

1. `src/features/<name>/variant-seam.ts`: the production version, usually a component that renders nothing.
2. `src/features/<name>/index.ts`: export only what the seam exports.
3. The dev-only code, in the feature's other folders, such as `components/`.
4. `variants/development/features/<name>/variant-seam.ts`: the replacement, with each export typed as `typeof Real.x` (`import type * as Real from '@/features/<name>/variant-seam'`).
5. In `scripts/variant-swaps.js`, add the swap, and add the feature to `DEV_ONLY_FEATURES`.
6. Run the release check.

The showcase's home button carries the marker (`BUILD_VARIANT_MARKER`, used as a `testID`). Whatever replaces it must keep a `__BUILD_VARIANT_DEVELOPMENT__` string in the development bundle.

The showcase's route, `src/app/showcase.tsx`, ships in production, where its seam renders nothing and only the back button shows. Its sample copy is in `src/features/showcase/sample-text.ts`, outside `src/i18n`, so it never ships.

### Swapping a platform adapter

The target is the adapter in `src/utils/`; its normal version does the production behavior, often nothing. Type the replacement's exports against it in the same way.

### Adding a variant

Add it to `SWAPS` and add npm scripts for it. `scripts/variant-swaps.test.ts` and the release check assume that `development` is the only one, so both need updating: the check expects every variant to contain a marker and every dev-only feature.
