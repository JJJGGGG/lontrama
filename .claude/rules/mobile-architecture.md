---
paths:
  - "apps/mobile/**"
---

# Mobile architecture

Feature-first: each domain lives in `apps/mobile/src/features/<domain>/`. Routes in `src/app/` compose features: they may call a feature's public hooks and pass the results to its components; no logic, no data access. Copied and adapted from Zeogloo; the choices marked "(mine)" are Claude's, not the user's.

- **Decision:** Code is organized feature-first: each domain lives in `src/features/<domain>/` with `model`, `repository`, `service`, `hooks`, `components` and an `index.ts` public API.
  - **Why:** Grouping by domain keeps each change, and each Claude Code session, inside one folder; top-level layer folders scatter one domain across the tree.
  - **Implications:** `eslint-plugin-boundaries` and file-level lint rules in `apps/mobile/eslint.config.js` enforce the folders and import directions.

- **Decision:** `repository.ts` is the only file of a feature that reaches the API, through the typed client in `src/api/`, and it parses every response with the schema from `@lontrama/contracts` (`.claude/rules/contracts.md`).
  - **Why:** One place per feature for data access keeps services testable with a fake, and the raw JSON is never trusted.
  - **Implications:**
    - `src/api/client.ts` is the only file that calls `fetch`; it throws typed errors and parses non-2xx bodies with `errorResponseSchema`.
    - Only repository files import `src/api/`, plus `src/hooks/api-client.tsx` (next decision).
    - The client accepts only paths that start with a single `/` and stay on the base URL's host, never follows redirects, and times out after 10 seconds, including while reading the body.
    - `repository.fake.ts` is the in-memory version for tests.

- **Decision:** `src/hooks/api-client.tsx` creates the app's one API client and hands it to feature hooks through `useApiClient()`; it is the one non-repository file that imports `src/api/` (mine).
  - **Why:** Feature hooks need a client to build their repository, and without a services container this is the smallest way to give it to them.
  - **Implications:** The root layout passes `baseUrl` to `ApiClientProvider`; no other code creates a client.

- **Decision:** TanStack Query is the only way React reads and writes data.
  - **Why:** It gives loading and error state, caching and refetching in one tool, instead of `useEffect` data hooks.
  - **Implications:**
    - UI gets data only through feature hooks, and components never import `@tanstack/*`.
    - The `QueryProvider` defaults are mine: default `networkMode`, `retry: false`, `staleTime` 30 seconds; Zeogloo's local-first defaults don't fit an HTTP API.
    - A write invalidates the query keys it changes.

- **Decision:** `hooks.ts` builds its feature's service from its repository; there is no services container (mine).
  - **Why:** With one or two features a container and a provider only add files; Zeogloo's `ServicesProvider` can come back when features need each other's services.
  - **Implications:** `hooks.ts` may import its own `repository.ts` and `service.ts`; components may not.

- **Decision:** Features depend on each other in one direction, through `index.ts` only (or `model.ts` from pure code).
  - **Why:** Event buses between features hide dependencies instead of removing cycles.
  - **Implications:** If two features need each other, stop and ask: the shared part belongs in `domain/`, or they are one feature.

- **Decision:** Route files in `src/app` declare one component, the default-exported screen or layout.
  - **Why:** Routes stay composition only, and their pieces can be tested without the router.
  - **Implications:** Other components live in their own files; `react/no-multi-comp` enforces the one-component part.

- **Decision:** The dev-only crypto self-check is gated by `isDevBuild` (`src/config/build.ts`, the only place that reads `__DEV__`), and `src/` has no other dev flags (mine).
  - **Why:** Metro removes `__DEV__` branches from release bundles, and the user approved leaving the self-check this way when build variants were added; new dev-only code uses a variant (`build-variants.md`).
  - **Implications:** The self-check and the `http:` allowance in `src/config/env.ts` are its only uses. The self-check (`features/crypto-self-check`) shows `ok`, or the failing check's name and error class, never key material or plaintext; its fixed test values come from `@lontrama/crypto/self-check-fixtures`.

- **Decision:** The API base URL comes from `EXPO_PUBLIC_API_URL`, read from the repo's root `.env` by `metro.config.js` and validated with zod at startup in `src/config/env.ts`.
  - **Why:** The repo keeps one `.env`, and a wrong URL should fail at startup, not on the first request.
  - **Implications:**
    - The root layout calls `loadEnv()` and renders `ConfigError` instead of the app when the value is missing or invalid.
    - `metro.config.js` copies only `EXPO_PUBLIC_*` entries, so nothing else from the root `.env` reaches the app.
    - `http:` URLs are accepted only in development (mine).

## Inside a feature
- model.ts: domain types and pure functions. No React, no expo-*, no I/O.
- repository.ts: the only file that imports `src/api/`. Exports an interface and a factory. Returns models. No business rules.
- repository.fake.ts: in-memory implementation of the interface, for tests.
- service.ts: business rules, one method per use case, named as a user would say it. Receives repositories, the clock and id generation as parameters. Imports the repository interface with `import type` only.
- hooks.ts: TanStack Query. A query hook calls one service method; a mutation hook calls one and invalidates every key it affects. Keys come from `src/hooks/queryKeys.ts`. No business logic.
- components/: render and handle events. Data from the feature's hooks only.
- index.ts: the public API. Outside the feature, import only from index.ts (or model.ts from pure code). Never import the feature's own index.ts from inside it.

## Shared code
- `src/api/`: the typed API client and its error classes.
- `src/domain/`: shared kernel, pure and small. Every folder may import it.
- `src/components/ui/`: design system, domain-free, and the app-shell components moved out of route files.
- `src/hooks/`: app-wide providers (`QueryProvider`, `ApiClientProvider`) and `queryKeys.ts`.
- `src/utils/`: platform adapters and their pure helpers.
- `src/theme/`, `src/i18n/`, `src/config/`: tokens, copy, validated settings.
- Screen-level flow tests live in `__tests__/` at the app root, because expo-router treats test files in `src/app/` as routes. Component tests live next to the component.
