---
paths:
  - "apps/api/**"
---
# API architecture

Feature modules under `apps/api/src/modules/<domain>/`, layered controller → service → repository → model, with the shared pieces in `src/config`, `src/db` and `src/common`. Who decided each item is marked: **user** or **Claude** (a choice of mine that the user has not reviewed one by one).

## Layers

- **Decision:** Each domain is a module folder with `<domain>.controller.ts` (HTTP only), `.service.ts` (business rules), `.repository.ts` (the only file that imports drizzle-orm, `pg` or the db client), `.model.ts` (pure types and functions), `.repository.fake.ts` (in-memory fake for tests), `.tokens.ts`, `.module.ts` and an `index.ts` public API. (user, in the step brief; the file naming is Claude's)
  - **Why:** One direction of imports keeps each change inside one module and keeps services testable without a database, as in Zeogloo.
  - **Implications:**
    - A service imports its repository interface with `import type` only, and receives the clock, id generation and other services as constructor parameters.
    - Other modules import a module only through its `index.ts`, and only if `eslint.config.mjs` lists the dependency.
    - `eslint-plugin-boundaries` and `no-restricted-imports` enforce this in `apps/api/eslint.config.mjs`; only `src/lambda.ts` may import Lambda packages.

- **Decision:** Every constructor parameter of a Nest class has an explicit `@Inject(TOKEN)`, and `emitDecoratorMetadata` stays off. (user)
  - **Why:** esbuild can't emit decorator metadata, and Vitest doesn't either, so tests behave like the bundle.
  - **Implications:**
    - Without metadata a missing `@Inject` is not a startup error: Nest builds the class with `undefined` and it fails on first use. A lint rule (`no-restricted-syntax` in `apps/api/eslint.config.mjs`, with `test/inject-rule.test.ts` proving it fires) rejects the omission. The lint rule is Claude's.
    - The `/health` e2e test and the bundle smoke test also exercise the service → repository path.

## Runtime and build

- **Decision:** `apps/api` runs on Nest 12 as an ES module package (`"type": "module"`) and uses Vitest instead of Jest; Nest 11 was rejected. (user)
  - **Why:** Nest 12 ships ES modules only and uses `import.meta`, so Jest in CommonJS mode can't load it; the user chose Vitest over Jest in ESM mode.
  - **Implications:**
    - `packages/contracts` and `packages/crypto` stay on Jest for now; moving them to Vitest is a possible later cleanup.
    - Vitest reads `experimentalDecorators` from `tsconfig.json`, and nestjs-pino is inlined in `vitest.config.ts` so each test app gets its own root logger.

- **Decision:** The API is bundled by esbuild into `dist/main.mjs` (server) and `dist/lambda.mjs` (Lambda handler `lambda.handler`), as ES modules with no `node_modules` at runtime. (user)
  - **Why:** `packages/contracts` and `packages/crypto` export TypeScript source, and Lambda wants one small bundle.
  - **Implications:**
    - `test/bundle.smoke.test.ts`, part of `npm test`, bundles into a folder with no `node_modules` and runs the `.mjs` files in a clean environment with `--no-experimental-require-module`, as Lambda does (it disables `require(esm)`).
    - The optional Nest packages (`@nestjs/microservices`, `@nestjs/websockets` and the like) are external and unused.
    - `scripts/dev.mjs` rebuilds and restarts the server for local development, replacing `nest start --watch`, which uses plain `tsc` and can't run source-exporting workspace packages. (Claude)

- **Decision:** The esbuild bundle starts with a `createRequire(import.meta.url)` banner, accepted by the user as temporary. (user)
  - **Why:** `@nestjs/throttler` is still CommonJS and calls `require()` on Node built-ins, which throws "Dynamic require is not supported" inside an ES module bundle.
  - **Implications:**
    - Remove the banner in `scripts/bundle.mjs` once `@nestjs/throttler` ships ESM.
    - It does not rely on CommonJS loading ESM at runtime, because everything is bundled.
    - `keepNames` keeps class names in the bundle, because logs name an error by its class (Claude).

- **Decision:** One Docker image, built from the repo root with `apps/api/Dockerfile`, runs both as a Lambda container image (default `CMD lambda.handler`) and as a container server (`--entrypoint node … /var/task/main.mjs`). (user)
  - **Why:** It keeps the backend portable, as `project-decisions.md` requires.
  - **Implications:**
    - The final stage is `public.ecr.aws/lambda/nodejs:24` holding only the two bundles: no `node_modules`, no dev dependencies, no sourcemaps, and a numeric non-root user.
    - The base images float on their tags; see the accepted risk below.

- **Decision:** Local Postgres runs in docker compose as `postgres:17`, the major version of the Aurora PostgreSQL engine in `infra/`; the RDS Data API supports it from 17.4 (AWS docs, checked on 2026-12-02). (user)
  - **Why:** Development should match the engine it deploys to.
  - **Implications:**
    - The db client picks the driver in one file (`src/db/client.ts`); the pool connects on the first query, so the app starts without a database.
    - The app does not run migrations at startup; on AWS they run from the deployer's machine (see "Data API").

## Data API

- **Decision:** `DB_DRIVER=data-api` reaches Aurora through the RDS Data API, with `DB_RESOURCE_ARN`, `DB_SECRET_ARN` and `DB_NAME` instead of `DATABASE_URL`. (user)
  - **Why:** Lambda has no VPC access, and the Data API is plain HTTPS.
  - **Implications:**
    - `Db` is the type both drivers share, but the shape of a raw `db.execute()` result differs between them, and the tests mock the Data API, so real result shapes and types are checked after the first deploy.

- **Decision:** The db client retries `ExecuteStatement` and `BeginTransaction`, and only on `DatabaseResumingException`, every 2 s with no attempt starting after 20 s; it never retries a commit or a rollback. (scope and the 20 s: user; the 2 s: Claude)
  - **Why:** A paused cluster takes about 15 s to resume, and the first request should succeed when it can.
  - **Implications:**
    - That the statement did not run is our reading of the API reference, which says the request "was cancelled" and to "wait a few seconds and try again", not an explicit guarantee; it is checked in the post-deploy list, and if it is wrong a retry could apply a write twice.
    - A cluster paused for more than a day can take longer than the deadline, so that request fails and a later one succeeds.
    - A retry resends the same command object, so a `.prepare()`d query must not be shared between concurrent requests (Claude).
    - The check of that reading is the first item of "Verify after the first deploy" in `docs/deploy.md`.

- **Decision:** Migrations run against Aurora from the deployer's machine with `npm run db:migrate:aws`, using drizzle's Data API migrator and a named AWS profile. (user; requiring `AWS_PROFILE` is Claude's)
  - **Why:** A one-off Lambda would add an image, a role and an invoke step.
  - **Implications:**
    - `scripts/data-api-migration.mjs` is the one exception to "only repository files touch the database, and only the db client file picks the driver" (Claude).
    - It wakes the cluster first, reusing the db client's retry with a 60 s deadline (Claude).

## Configuration, security and logging

- **Decision:** The environment is validated with zod at startup, and the app refuses to start if a variable is missing or wrong. Errors name variables and reasons, never values. (user)
  - **Why:** `DATABASE_URL` carries a password, and a misconfigured deployment should fail loudly.
  - **Implications:**
    - New variables go into `.env.example` with placeholder values and into `src/config/env.ts`.

- **Decision:** Logs never carry request or response bodies, headers, query strings or error messages. pino serializers are an allowlist: request id, method, path without query, status, and for an error its class name only. (user)
  - **Why:** The future agent endpoint receives plaintext, and any request data in a log is a leak.
  - **Implications:**
    - A global exception filter answers every error with the `ErrorResponse` contract (a fixed message for the status, plus the request id) and logs only the class name and status of a 5xx. `redact` paths for authorization and cookies stay as a second layer (Claude).
    - Paths are logged with route parameters, so a route must never put a secret or plan content in its path.
    - A route that logs on purpose must still follow `security.md`.

- **Decision:** Every request gets an id, generated per request or taken from API Gateway's `requestId` in Lambda, never from a client header. It is in every log line of the request, in the `X-Request-Id` response header and in error bodies. (user)
  - **Why:** Logs carry neither message nor stack, so a user's report can only be matched to them by this id.
  - **Implications:**
    - `errorResponseSchema` lives in `packages/contracts` (user).
    - The generated id uses the Web Crypto `randomUUID`. It is a correlation id, not a key or a token, so it is outside the `packages/crypto` rule; it must never be used for tokens, sessions or anything security-relevant (Claude).

- **Decision:** In Lambda a successful request is logged as "request completed". `completionMessage` (`src/common/logging.ts`) relabels it, judging by `res.headersSent`. (Claude)
  - **Why:** The Lambda adapter's synthetic request always reads as aborted to pino-http, so every successful request was logged as "request aborted". The user asked to suppress that line, but it is the only completion line (status, latency, request id), so suppressing it would remove every access log in Lambda.
  - **Implications:**
    - Outside Lambda pino-http's own message is kept.

- **Decision:** The client IP for rate limiting comes from `req.ip`, with Express `trust proxy` set from `TRUST_PROXY_HOPS` (default 0, never `true`). In Lambda it is always 0. (Claude)
  - **Why:** A client can write anything in X-Forwarded-For; the adapter sets the socket address to the API Gateway event's `sourceIp`, which it can't.
  - **Implications:**
    - The smoke test proves a spoofed X-Forwarded-For doesn't change the bucket in Lambda.
    - A container server behind a load balancer sets `TRUST_PROXY_HOPS` to the real number of proxies; too high a value makes the IP spoofable.

## Accepted risks

- **Decision:** The in-app throttler (`@nestjs/throttler`, 60 requests a minute per IP, a constant chosen by Claude) is best effort and per instance. (accepted by the user)
  - **Why:** There is no shared store without a NAT Gateway or VPC, so in Lambda each instance counts on its own, which deviates from "no in-memory state between requests".
  - **Implications:**
    - On AWS the real limit is the HTTP API stage throttle (`infra.md`): global rate and burst, not per IP. WAF can't attach to an HTTP API. The budget kill switches back it up.
    - Mobile carriers in Chile use CGNAT, so many unrelated users can share one IP. 60 a minute per IP is fine for the beta. Once auth exists, the tracker should key on the user id for authenticated routes and keep the IP only for anonymous ones. Not built now.
    - `GET /health` (liveness) skips the throttler so probes that share one IP are not answered with 429; `GET /health/ready` is throttled, because it queries the database (Claude).

- **Decision:** `GET /health` is liveness and never touches the database; `GET /health/ready` runs `SELECT 1` through the repository, and nothing automatic (monitors, load balancer checks) may call it. (user)
  - **Why:** An automatic call would keep Aurora from auto-pausing.
  - **Implications:**
    - `apps/api/CLAUDE.md` repeats this next to the commands.

- **Decision:** `AppModule.register` and `createApp` accept `logStream`, `extraModules`, `requestIdFrom`, `successMessage` and `newId` options. (Claude)
  - **Why:** The tests read the logs, add routes that fail on purpose, and bundle a fixture entry; Lambda supplies the platform request id and log text.
  - **Implications:**
    - The test hooks widen the production surface slightly; only the two entry points and the tests call them.

- **Decision:** The Dockerfile's base images (`node:24-slim` and `public.ecr.aws/lambda/nodejs:24`) float on their tags and are not pinned by digest for now. (user)
  - **Why:** A digest freezes the image, so base-image security updates stop until someone bumps it by hand; the user chose to defer that until there is a process for it.
  - **Implications:**
    - Two builds of the same commit can differ when a base image is updated.
    - How to pin later, and what it costs, is in `apps/api/CLAUDE.md`. If the images are pinned, pin the final stage (the one that ships) first.
