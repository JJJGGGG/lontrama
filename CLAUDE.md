# Lontrama

A mobile app where couples, and later groups of friends, save date ideas and turn them into plans. Everything inside a group is end-to-end encrypted; the server stores only ciphertext for it. A portfolio project, with monetization possible later.

Stack: npm workspaces monorepo. Expo (React Native) app, NestJS API with Drizzle and Postgres, libsodium in `packages/crypto`, zod contracts, and AWS serverless (Lambda, API Gateway, Aurora Serverless v2, Cognito, Bedrock) defined with AWS CDK in TypeScript. Node 24 (`.nvmrc`).

## Commands

Run from the root:

- `npm install`: install every workspace and set up the husky pre-push hook.
- `npm run lint`: lint root-level files, then every workspace that has a `lint` script.
- `npm run typecheck`: type-check every workspace that has a `typecheck` script.
- `npm test`: run the tests of every workspace that has a `test` script.
- `npm run synth -w @lontrama/infra`: synthesize the CDK stack offline, with cdk-nag. `diff`, `deploy` and `destroy` talk to AWS (`docs/deploy.md`).

A workspace adds its `lint`, `typecheck` and `test` scripts when it gets code. It extends `tsconfig.base.json` and `eslint.config.base.mjs`.

## Repository map

Created in later steps:

- `packages/crypto/`: the only code that imports libsodium.
- `packages/contracts/`: zod schemas shared by the app and the API.

Today:

- `apps/mobile/`: the Expo app (SDK 58, expo-router). See `apps/mobile/CLAUDE.md`.
- `apps/api/`: the NestJS API on Nest 12 (ES modules, tested with Vitest). Feature modules: controller → service → repository → model. See `apps/api/CLAUDE.md`.
- `infra/`: the AWS CDK app, one stack per environment. See `.claude/rules/infra.md` and `docs/deploy.md`.
- `docs/`: longer documentation (contributing, deploying, design rationale, plans).
- `.claude/rules/`: project decisions, code style and security rules.
- `.claude/agents/`: the reviewer agents.
- `.claude/hooks/`: the lint hook that runs after every edit.

## Architecture

- Group content is end-to-end encrypted; the server never holds group keys. The planning agent is the only, transient exception.
- Only `packages/crypto` imports the crypto library; no other code implements crypto primitives.
- In the API, only repository files touch the database, and only the db client file picks the driver.
- The backend is portable: `main.ts` for a normal server, `lambda.ts` for Lambda, and no in-memory state between requests.

Details: `.claude/rules/project-decisions.md`.

## Git and GitHub

- Never push to main or release directly; never run `git push --force`; never change GitHub repository settings, propose them instead.
- Branch flow and naming: `docs/contributing.md`.

## Before finishing any change

Not skippable, for every commit:

- `npm run lint`, `npm run typecheck` and `npm test` pass, with no new warnings in files you touched.
- Every code commit: run the `clean-code-reviewer` agent and fix what it reports.
- Every commit that touches any of the following: run the `security-reviewer` agent and fix what it reports.
  - `packages/crypto`
  - auth
  - group permissions (NestJS guards)
  - code that logs request data
  - environment variables
  - IAM in `infra/`
  - the planning agent
  - the handling of links or user content
  - Claude Code configuration: `.claude/settings*.json`, `.claude/hooks/`, `.claude/agents/`, `.claude/rules/`
  - `.gitignore`, `.husky/` and the gitleaks config (`.gitleaks.toml`, `.gitleaksignore`)

## Docs and decisions

- `docs/` holds longer documentation (design rationale, plans).
- Project decisions live in `.claude/rules/` and follow the format in `.claude/rules/recording-decisions.md`. Rules load automatically, always or by path.
- In summaries, commits and docs, don't present your own choices as the user's decisions; mark them as yours.

## Working rules

- Plan first: read what you need, then show me a short plan (files to create or change, commands to run) and wait for my OK before writing anything.
- Work in small steps, one concern per commit, on a branch `chore/<step-name>` created from main. Never push to main or release, never change GitHub repository settings (propose them instead), never run `git push --force`.
- Never read, print or edit `.env` files or anything with real secrets. Use `.env.example` with placeholder values.
- Ask me before adding any dependency that this prompt doesn't name, and before changing a public interface.
- If the same check fails 3 times in a row with the same error, stop and report what you tried. Don't loop.
- Never run `cdk deploy`, `cdk destroy` or any command that creates or deletes AWS resources without my explicit OK in this session; show `cdk diff` first.
- Use the current stable versions. Where Zeogloo already pins a version (Expo SDK, React Native, ESLint, TypeScript, Jest, husky), use the same one.
- Before finishing: follow "Before finishing any change" above.
- End with a summary: what you did, deviations from the plan and why, decisions you took (mark them as yours, not mine), and anything left for me to do by hand.
