---
name: project-decisions
description: Decisions that apply to the whole project (monorepo, encryption, crypto boundary, backend, hosting, auth, AI, analytics, infra, safety, license).
---

# Project decisions

- **Decision:** The repo is a monorepo with npm workspaces: `apps/mobile` (Expo), `apps/api` (NestJS), `packages/crypto`, `packages/contracts` (zod) and `infra` (AWS CDK).
  - **Why:** The app, the API and the infrastructure share types, contracts and crypto code, and change together.
  - **Implications:**
    - Request and response shapes live in `packages/contracts` and are shared by the app and the API.

- **Decision:** Everything inside a group is end-to-end encrypted from the MVP: cards, threads, reactions, availability, dates and recommendations. The server stores only ciphertext for those.
  - **Why:** Plans between couples and friends are private, and the privacy promise must hold from the first release, not be retrofitted.
  - **Implications:**
    - Private ideas outside a group, profiles and preferences use standard server-side encryption (RDS encryption at rest with KMS), so the server can read them.
    - Friendships and group membership are visible to the server.
    - The server can't validate encrypted content, so every rule about group content is enforced by the clients.

- **Decision:** The server never holds group keys and never decrypts stored group content. The planning agent is the only exception, and it is transient: the subscriber's device decrypts and sends, per request, only the user's own data and content from group members who turned on the per-group switch "Allow the agent to use what I publish in this group" (off by default). Bedrock processes it; it is never stored or logged. The agent's output is a draft card that the user reviews, edits and sends, and the client encrypts it into the group.
  - **Why:** A server that can decrypt is a backdoor; the agent needs plaintext, so it gets only what the user's device chooses to send, with the authors' consent, for one request.
  - **Implications:**
    - The agent never uses another member's preferences or budget.
    - Agent requests and responses are excluded from logs, traces and analytics.
    - Moderation relies on verifiable reports sent by a group member's device, metadata available under a court order, and account bans.

- **Decision:** Account recovery restores server-side data; group keys are recovered by another member re-sharing them after confirming the new device (QR preferred). An optional recovery code ("Back up your groups" in settings) covers the case where every member loses their devices.
  - **Why:** Private ideas, profile and preferences use server-side encryption, so the account alone restores them; group keys never reach the server, so they must come from a member's device or from the user's own backup.
  - **Implications:**
    - Without the recovery code, a group whose members all lose their devices loses its history.
    - Key backup based on passkey PRF is to be researched; Expo support is unknown.

- **Decision:** Only `packages/crypto` imports the crypto library (libsodium). No other code implements crypto primitives.
  - **Why:** One small, reviewed place for crypto keeps mistakes contained and makes the library replaceable.
  - **Implications:**
    - The app and the API call `packages/crypto`'s functions; lint enforces the import boundary.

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

- **Decision:** Analytics are our own events through Firehose → S3 (Parquet) → Athena, and events never include plan content, places or times.
  - **Why:** Third-party analytics would send user data to outside companies; our own pipeline keeps it in our account and costs little.

- **Decision:** Infrastructure is code, with AWS CDK in TypeScript, under a monthly budget of USD 20 with kill switches.
  - **Why:** One language across the repo, reviewable infrastructure changes, and a hard cap on cost for a portfolio project.
  - **Implications:**
    - `cdk deploy`, `cdk destroy` and any command that creates or deletes AWS resources run only with the user's explicit OK, after `cdk diff`.

- **Decision:** Users must be 18 or older. There are no user-uploaded photos, no links in threads, and cards accept links only from an allowlist.
  - **Why:** It shrinks the moderation and safety surface, which matters more because group content is end-to-end encrypted.
  - **Implications:**
    - The server can't see links inside encrypted content, so both clients enforce the rule: the sending client blocks non-allowlisted links in cards and any link in threads, and the receiving client renders them as plain, non-clickable text.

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
