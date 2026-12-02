# syntax=docker/dockerfile:1
#
# One image for both ways to run the API. Build from the repo root:
#   docker build -f apps/api/Dockerfile -t lontrama-api .
#
# Lambda (container image): the default CMD, handler lambda.handler in lambda.mjs. infra/ builds it
# for linux/arm64 and excludes from the context what Dockerfile.dockerignore lists.
# Container server:
#   docker run --rm -p 3000:3000 --env-file .env --entrypoint node lontrama-api /var/task/main.mjs

# The bundles don't depend on the CPU, so this stage always runs on the build machine's own platform.
# Building the arm64 image for Lambda then needs no emulation: the final stage runs no commands.
FROM --platform=$BUILDPLATFORM node:24-slim AS build
WORKDIR /repo
# husky's prepare script needs git, and a build has no use for it.
ENV HUSKY=0

# The manifests first, so the dependency layer is cached until one of them changes. npm checks the
# lockfile against every workspace, so all of them are needed here.
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY apps/mobile/package.json apps/mobile/
COPY packages/contracts/package.json packages/contracts/
COPY packages/crypto/package.json packages/crypto/
COPY infra/package.json infra/
RUN npm ci --ignore-scripts --workspace @lontrama/api

# packages/contracts exports TypeScript source, so its code goes into the bundle with the API's.
COPY tsconfig.base.json ./
COPY packages/contracts packages/contracts
COPY apps/api apps/api
WORKDIR /repo/apps/api
RUN node scripts/build.mjs

# The final image holds only the two bundles: no node_modules, no dev dependencies, no sourcemaps.
FROM public.ecr.aws/lambda/nodejs:24
COPY --from=build /repo/apps/api/dist/main.mjs /repo/apps/api/dist/lambda.mjs ${LAMBDA_TASK_ROOT}/
# Not root when run as a container server. Lambda picks its own user.
USER 10001:10001
CMD ["lambda.handler"]
