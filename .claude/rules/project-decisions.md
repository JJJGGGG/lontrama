---
name: project-decisions
description: Decisions that apply to the whole project (monorepo, encryption, backend, hosting, auth, AI, analytics, infra, safety, license).
---

# Project decisions

- **Decision:** The repo is a monorepo with npm workspaces: `apps/mobile` (Expo), `apps/api` (NestJS), `packages/contracts` (zod) and `infra` (AWS CDK).
  - **Why:** The app, the API and the infrastructure share types and contracts, and change together.
  - **Implications:**
    - Request and response shapes live in `packages/contracts` and are shared by the app and the API.

- **Decision:** End-to-end encryption is dropped, and group content will instead be encrypted server-side with a per-group KMS data key; decided by the user.
  - **Why:** Lontrama must be able to act on reports and court orders, so it can't be used to coordinate organized crime.
  - **Implications:**
    - The server can read group content.
    - The KMS encryption is separate work that is not designed or built yet (`docs/crypto.md`), covered by the Jira card "Per-group encryption with KMS".
    - Private ideas outside a group, profiles and preferences use standard server-side encryption (RDS encryption at rest with KMS).
    - Friendships and group membership are visible to the server.
    - Moderation stays: the service can act on reports and court orders, and ban accounts; how is decided later.

- **Decision:** Access to group content will be audited. (user)
  - **Why:** The server can read group content, so each access has to be accountable (Claude's wording).
  - **Implications:**
    - It is not designed or built yet.
    - Who can decrypt and how auditing works are not decided; they belong to the Jira card "Audited access to group content".
    - Proposed, not decided, for that card: a moderation role with MFA, used only for verifiable reports or court orders, that sees only the reported content, with every access logged and access limited to designated moderators.

- **Decision:** The backend is NestJS with feature modules (controller → service → repository → model), using Drizzle and Postgres. Only repository files touch the database.
  - **Why:** The same feature-first, one-direction layering as Zeogloo keeps each change inside one module and keeps services testable without a database.

- **Decision:** Group membership and permission checks live in NestJS guards, never repeated ad hoc in controllers or services.
  - **Why:** One place for access checks keeps them consistent and reviewable; checks scattered across controllers and services are easy to miss on a new route.
  - **Implications:**
    - Every new route on group data is covered by a guard.

- **Decision:** Hosting is serverless on AWS: Lambda and API Gateway, Aurora Serverless v2 with auto-pause, and Drizzle through the RDS Data API, in us-east-1, with no NAT Gateway.
  - **Why:** It costs close to nothing while there's no traffic, and us-east-1 has every service the app needs.
  - **Implications:**
    - The backend stays portable: two entry points (`main.ts` for a normal server, `lambda.ts` for Lambda; only `lambda.ts` imports Lambda code), one Docker image, and no in-memory state between requests.
    - Only the db client file picks the driver: the Data API in Lambda, node-postgres for a normal server or local development.
    - Bedrock, Cognito and SES sit behind our own interfaces.
    - Without a NAT Gateway, Lambdas reach AWS services through their public endpoints or the Data API, not through a VPC route to the internet.

- **Decision:** Auth is Cognito through OIDC with `expo-auth-session` (no Amplify): passkeys, Google and Apple to sign in, an email code only as a fallback for account recovery, and no passwords.
  - **Why:** Passkeys and social sign-in avoid password handling, and OIDC keeps the app independent of AWS client libraries.
  - **Implications:**
    - The auth step verifies what Cognito supports and enforces the rest in our own flow (for example, keeping the email code to recovery only).

- **Decision:** AI runs on Bedrock, behind a per-user daily quota in the backend.
  - **Why:** It stays inside the AWS account and budget, and the quota caps the cost per user.
  - **Implications:**
    - Whether the planning agent may use other members' preferences or budget is not decided; the user expects it to probably be a per-group setting, and notes that the product focus is shifting toward proactively helping people organize get-togethers.

- **Decision:** Planning agent requests and responses may be stored and used in analytics, pending legal review under Ley 21.719 before any real user data is stored; needs explicit consent. (user)
  - **Why:** The earlier ban was copied from another project and doesn't apply to this one.
  - **Implications:**
    - The limits on analytics events and logs still apply, so storing them is deliberate and never goes through logs, and analytics events still carry no plan content, places or times (Claude's reading).

- **Decision:** Analytics are our own events through Firehose → S3 (Parquet) → Athena, and events never include plan content, places or times.
  - **Why:** Third-party analytics would send user data to outside companies; our own pipeline keeps it in our account and costs little.

- **Decision:** Infrastructure is code, with AWS CDK in TypeScript, under a monthly budget of USD 20 with kill switches.
  - **Why:** One language across the repo, reviewable infrastructure changes, and a hard cap on cost for a portfolio project.
  - **Implications:**
    - `cdk deploy`, `cdk destroy` and any command that creates or deletes AWS resources run only with the user's explicit OK, after `cdk diff`.

- **Decision:** Users must be 18 or older, and there are no user-uploaded photos.
  - **Why:** It shrinks the moderation and safety surface.

- **Decision:** The code is licensed under the Functional Source License (FSL-1.1-ALv2), the repo is public from the start, and secrets are never in the repo.
  - **Why:** It shows the work publicly while keeping the option to monetize; each version becomes Apache 2.0 after two years.
  - **Implications:**
    - Configuration examples use `.env.example` with placeholder values.

- **Decision:** Every pull request to `main` and `release` must pass two required checks: the `checks` job (lint, typecheck, tests and a full-history gitleaks scan) and CodeQL's `Analyze (javascript-typescript)`. This was decided by the user in the CI step.
  - **Why:** Branch protection can only require checks that always run, and the hooks can be skipped with `--no-verify`.
  - **Implications:**
    - CI downloads the gitleaks release binary instead of using a third-party action, and checks it against a SHA-256 hardcoded in `ci.yml` next to the version; bumping it is manual (`docs/contributing.md`).
    - CodeQL runs through `codeql.yml`; GitHub's CodeQL default setup stays off.
    - The gitleaks scan covers the full history for now; switching to the PR range is described in `docs/contributing.md`.
