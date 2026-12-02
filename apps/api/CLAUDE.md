# apps/api

The NestJS API: Express, Drizzle and Postgres, bundled by esbuild into ES modules for Lambda and for a plain container. The decisions and who made them are in `.claude/rules/api-architecture.md`; the project-wide ones in `.claude/rules/project-decisions.md`.

## Commands

From the repo root, add `-w @lontrama/api`, or run them from this folder:

- `npm run lint`, `npm run typecheck`, `npm test`: Vitest runs the unit tests, the e2e tests in `test/`, and the **bundle smoke test**, which builds the bundles and runs the `.mjs` files like Lambda does.
- `npm run build`: bundles `dist/main.mjs` (server) and `dist/lambda.mjs` (Lambda).
- `npm run dev`: rebuilds and restarts the server on every change. It reads the root `.env` and needs Postgres (`db:up`).
- `npm run db:up` / `db:down`: local Postgres 17 with docker compose, using the root `.env`. The host port is `POSTGRES_PORT` (default 5432); if you change it, `DATABASE_URL` must use the same port.
- `npm run db:generate` / `db:migrate`: drizzle-kit, using `DATABASE_URL` from the root `.env`. The scripts call `drizzle-kit` at `../../node_modules`, so they assume npm hoists it to the root.
- `npm run db:migrate:aws`: applies the migrations to Aurora through the RDS Data API. It needs a deployed stack and an AWS profile; the steps are in `docs/deploy.md`.
- Docker, from the repo root (fish):
  - `docker build -f apps/api/Dockerfile -t lontrama-api .`
  - Container server: `docker run --rm -p 3000:3000 --env-file .env --entrypoint node lontrama-api /var/task/main.mjs`
  - Lambda, with the runtime emulator in the base image: `docker run --rm -p 9000:8080 --env-file .env lontrama-api`, then post an HTTP API v2 event to `http://localhost:9000/2015-03-31/functions/function/invocations`.

## Pinning the base images (not done, on purpose)

The Dockerfile's two `FROM` images float on their tags (`.claude/rules/api-architecture.md`). To pin them by digest (fish):

1. `docker buildx imagetools inspect public.ecr.aws/lambda/nodejs:24` and `docker buildx imagetools inspect node:24-slim`; copy each `Digest: sha256:…` line.
2. In `apps/api/Dockerfile`, change each `FROM` to `<image>:<tag>@sha256:<digest>`. Pin the final stage first: it is the one that ships.
3. Cost: base-image security updates stop until the digests are bumped. A `docker` entry for `/apps/api` in `.github/dependabot.yml` can open those bumps as pull requests.

## Health checks

- `GET /health` is liveness: it never touches the database.
- `GET /health/ready` runs `SELECT 1`. **Nothing automatic (monitors, load balancer checks, uptime pingers) may call `/health/ready`**: it would keep Aurora from auto-pausing.

## Architecture

```
src/main.ts, lambda.ts   entry points (only lambda.ts imports Lambda packages)
src/app.ts, app.module.ts  createApp / configureApp / AppModule, shared by both entries
src/config/              zod env validation, APP_CONFIG, version
src/db/                  client.ts (the only file that picks the driver), the Data API retry, schema.ts, DbModule
src/common/              request id, logging, errors and the exception filter, throttle limit
src/modules/<domain>/    model, repository (+ fake), service, controller, module, tokens, index
test/                    e2e tests, the bundle smoke test, fixtures
scripts/                 esbuild bundle, build and dev scripts; the Data API migration script
events/                  the readiness event for a direct Lambda invoke
```

- Layers: controller → service → repository → model. The controller is HTTP only, the service holds business rules and gets its dependencies (repository, clock, ids) through `@Inject` constructor parameters, only the repository file touches Drizzle or the db client, and the model is pure.
- Every constructor parameter of a Nest class needs `@Inject(TOKEN)`; lint rejects the omission. Without it Nest passes `undefined` and fails on first use.
- Modules reach each other only through `index.ts`, and a dependency must be listed in `eslint.config.mjs`. Group membership and permission checks go in NestJS guards.
- Request and response shapes come from `@lontrama/contracts`; add the schema there first.
- Tests use the fake repository, never ORM mocks. A new module copies `src/modules/health` (service test with the fake, e2e test through `test/helpers/create-test-app.ts`).

## Logging and errors

- Never log request or response bodies, headers, query strings or error messages. The pino serializers in `src/common/logging.ts` are an allowlist; extend them deliberately, not by logging an object.
- Don't put a secret or plan content in a route path: paths are logged.
- Errors leave through `AllExceptionsFilter` as the `ErrorResponse` contract with the request id. Throw Nest `HttpException`s; don't build error bodies by hand.

## Environment

The app refuses to start if a variable is missing or wrong (`src/config/env.ts`). `DB_DRIVER` picks the variables it needs: `DATABASE_URL` for `node-postgres`, and `DB_RESOURCE_ARN`, `DB_SECRET_ARN` and `DB_NAME` for `data-api`. Add new variables there and to `.env.example`, with placeholder values. Never read or edit `.env` files.

## Adding a module

Copy `src/modules/health`, rename the files to `<domain>.<kind>.ts`, add the module to `AppModule`, and add the schema to `packages/contracts`. A route on group data needs a guard.
