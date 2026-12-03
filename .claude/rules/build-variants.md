---
paths:
  - "apps/mobile/**"
---

# Build variants

How to run, build and add one is in `docs/build-variants.md`. Choices marked "(mine)" are Claude's; the user approved them in the plan or didn't weigh in.

- **Decision:** New dev-only code, and implementations swapped in to test something, go behind a build variant when they must not reach the release bundle.
  - **Why:** The code is left out by the bundler instead of by a condition in `src/`, and a release-like build can still include it.
  - **Implications:**
    - `__DEV__` keeps its two current uses, through `isDevBuild`: the crypto self-check and the `http:` allowance (`mobile-architecture.md`).
    - Behavior that users configure, or that differs between real environments, is not a variant: it is app state or an `EXPO_PUBLIC_*` setting (mine).
    - `src/` never reads `BUILD_VARIANT` and never imports `variants/` (mine).

- **Decision:** The variants are production, which is an unset or empty `BUILD_VARIANT`, and `development`; there is no `preview` variant, EAS profile or per-variant app ID for now.
  - **Why:** A forgotten variable then gives production, and nothing else has a use yet.
  - **Implications:**
    - Any other value fails the build, `production` included (mine).
    - `start:dev` and `android:dev` select development; `start`, `android` and `ios` force production (mine).
    - `src/` holds the production version of every seam, and the variant holds the replacement.

- **Decision:** Swaps target only files in `src/utils/` and a feature's `src/features/<name>/variant-seam.ts`.
  - **Why:** A short list of places keeps every swappable file findable and the guards strict.
  - **Implications:**
    - The exact patterns and the resolver and lint guards are mine; they are listed in `docs/build-variants.md`.
    - A dev-only feature is listed in `DEV_ONLY_FEATURES`, and production code reaches it only through its seam (mine).

- **Decision:** `npm run check:release` must show that dev-only code is absent from the production bundle and present in the development one, and CI runs it.
  - **Why:** A search that finds nothing proves little unless the same search finds the code where it should be.
  - **Implications:**
    - Besides the marker, it reads the source maps, so a dev-only file without a marker is caught too (mine).
    - It covers Android only, and it is extended to iOS before an iOS release (mine).

- **From decision:** All UI copy goes through i18n (`ui/ui-copy.md`).
  - **Implications:**
    - Labels that only a variant build shows, such as "DEVELOPMENT", are not translated (mine).
