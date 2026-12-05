# Security

Day-to-day rules that follow from the decisions in `project-decisions.md`. The `security-reviewer` agent checks them.

- **From decision:** Group content is encrypted server-side with a per-group KMS data key (`project-decisions.md`).
  - **Implications:**
    - Logs, error messages and traces never contain group content (cards, threads, reactions, availability, dates, recommendations), now that the server can read it (Claude).

- **From decision:** Group membership and permission checks live in NestJS guards (`project-decisions.md`).
  - **Implications:**
    - The `security-reviewer` agent flags membership or permission checks in controllers or services, and routes on group data without a guard.

- **From decision:** Analytics are our own events, and events never include plan content, places or times (`project-decisions.md`).
  - **Implications:**
    - Logs, error messages, traces and analytics events never contain secrets, tokens, keys, PII, request bodies, or plan content, places or times.

- **From decision:** Users must be 18 or older, and there are no user-uploaded photos (`project-decisions.md`).
  - **Implications:**
    - Account creation enforces the 18+ rule.
    - No code path accepts user-uploaded images.

- **Decision:** Text written by users never becomes a link or other detected data. (user)
  - **Why:** A tappable address, phone number or URL in someone else's text can lead a person somewhere harmful.
  - **Implications:**
    - `AppText` sets `dataDetectorType="none"` and `TextField` sets `dataDetectorTypes="none"`, and neither lets a caller change it.
    - User text must be shown only through these or other components that detect nothing; review checks this, because nothing stops raw `Text` or a Paper component from showing it (mine).

- **Decision:** A single wrapper module, `src/utils/external-links.ts`, is the only code allowed to open anything outside the app, including the browser for Cognito sign-in, which gets its own function for auth sessions; there is no second exception. (user)
  - **Why:** One listed place can be reviewed, and user text still never becomes a link.
  - **Implications:**
    - The module doesn't exist yet; its path is listed in `apps/mobile/scripts/lint-bans.js` (the path was Claude's proposal).
    - Future needs, such as opening an address in a maps app, go through it too.
    - Its functions take specific inputs such as a place, never an arbitrary URL, and it doesn't re-export `Linking` (mine).
    - Lint doesn't ban `expo-auth-session` yet, so the auth step adds that ban for code outside the wrapper when it writes the auth session function (mine).
    - Elsewhere lint rejects `Linking`, `expo-linking`, `expo-web-browser` and turning data detection on (mine).

- **Decision:** Navigation takes only literal app paths: lint requires a literal path starting with `/` in a JSX `href` attribute and in `router.push`, `navigate`, `replace`, `dismissTo` and `prefetch`, and rejects importing `useRouter` or renaming `router`; fine for now, and revisited when a dynamic route is needed. (user)
  - **Why:** `expo-router` opens external URLs given as routes.
  - **Implications:**
    - The exact rules were Claude's proposal, accepted by the user.
    - A dynamic route needs a reviewed change to these bans (mine).

- **From decision:** Secrets are never in the repo (`project-decisions.md`).
  - **Implications:**
    - Secrets are kept out of Claude Code and the repo by four layers: the `PreToolUse` hook `.claude/hooks/block-env-files.mjs` (blocks file tools on any `.env*` file except `.env.example`), the deny rules in `.claude/settings.json` (env files, signing keys, `~/.aws`, `~/.ssh`), `.gitignore` (`.env` and `.env.*` except `.env.example`, signing keys, credentials files), the gitleaks pre-commit hook `.husky/pre-commit` with `.gitleaks.toml`.
    - The pre-commit hook can be skipped with `--no-verify`, so a gitleaks job in CI scans the full history; GitHub push protection is a proposed repository setting.
    - How to install gitleaks and what to do when a secret leaks are in `docs/security.md`.
    - The deny rules list env file names explicitly (`.env`, `.env.local`, `.env.*.local`, `.env.development`, `.env.production`, `.env.staging`, `.env.test`). For file tools they are a second layer behind the hook; for Bash they are the only one, so a new env file name must be added to the Bash patterns.
    - The Read and Edit deny rules don't cover shell commands; the Bash deny patterns catch only the obvious cases (such as `cat .env`), so never read env files through the shell either.
    - Restart Claude Code after changing `.claude/settings.json`, because new deny rules did not apply to an already running session when we tested them.
    - New environment variables go into `.env.example` with placeholder values, and nothing secret goes behind the `EXPO_PUBLIC_` prefix, which is inlined into the app bundle.

- **From decision:** Hosting is serverless on AWS with no NAT Gateway; infrastructure is code with AWS CDK (`project-decisions.md`).
  - **Implications:**
    - IAM grants in `infra/` are least privilege: no `*` actions or resources without a stated reason.
    - A new outbound destination (a third-party API, SDK, analytics service or CDN) needs the user's OK first.

## Pre-release list

- **Decision:** A limited database user for the app exists before beta 1, whose testers are real users. (user)
  - **Why:** Until then the app can alter or drop any table.
  - **Implications:**
    - It needs SQL run after a deploy and its own secret, and the function's role then reads that secret instead of the master one.

- **Decision:** Per-group KMS encryption exists before real users' group content is stored, and stored planning agent data gets the same protection as group content. (user)
  - **Why:** Until it exists, nothing gives that data the per-group protection the project promises (Claude's wording).
  - **Implications:**
    - The work is in the Jira cards "Per-group encryption with KMS" and "Audited access to group content".
    - Storing real users' agent data also waits for the legal review and explicit consent in `project-decisions.md`.
    - Beta 1 testers count as real users (user), so these conditions apply before beta 1 stores their group content or agent data.

- **Decision:** Audited access to group content exists before real users' group content is stored, beta 1 included. (Claude's plan wording, approved by the user)
  - **Why:** The server can read that content, so access has to be accountable from the first real user (Claude's wording).
  - **Implications:**
    - The audit requirement also covers stored planning agent data. (user)
    - Who can decrypt and how auditing works are not decided; they belong to the Jira card "Audited access to group content".

## Accepted risks

- **Decision:** For now the API connects to Aurora as the master user, with the secret RDS manages and rotates. (user)
  - **Why:** A limited user needs SQL run after the deploy and a second secret, and there are no real users yet.
  - **Implications:**
    - A flaw in the API could change or drop the schema.
    - It ends with the limited user in the pre-release list.

- **Decision:** The Claude Code guardrails keep the gaps listed below; they are not closed for now.
  - **Why:** Closing them costs more (a sandbox for every shell command, home-wide rules) than the risk is worth while local env files hold only development values.
  - **Implications:**
    - Bash can still read env and key files despite the deny rules and the hook.
    - Against that, the real protection is that local `.env` files hold only development values, real credentials live only in AWS (SSO, SSM Parameter Store or Secrets Manager), `.gitignore` keeps env files out of commits, and the gitleaks pre-commit hook catches known token formats and high-entropy strings.
    - The env hook sees only a tool's arguments, so a Grep or Glob over a whole directory depends on the tool skipping hidden and gitignored files.
    - That case was not tested live, because the Grep and Glob tools weren't available in the test session; only the hook's unit tests cover the argument checks.
    - Glob patterns are blocked only when a path segment literally starts with `.env`, so a pattern like `.e*` can list env file names, but not their contents.
    - The signing-key deny rules (`**/*.pem` and the rest) cover only the repo, because Claude Code asks before reading outside the project and `~/.aws` and `~/.ssh` are denied.
    - The reviewer agents' read-only command list is an instruction only, because the agent `tools:` frontmatter can't restrict Bash commands.
    - Skipping `eslint.config.*` and `.claude/hooks/` in the lint hook only delays their execution: the next lint runs an edited ESLint config, and an edited hook runs on its next matching tool call, so review changes to these files before continuing.
    - The lint hook doesn't detect hard links to files outside the project; they can't be created by accident and the agent has no reason to make one (accepted by the user).
    - No test fails if `--no` is removed from the lint hook's `npx` call, because the tests force npm offline (accepted by the user).

- **Decision:** The gaps in the lint bans on opening links are accepted as known risks. (user)
  - **Why:** The bans catch accidents, not deliberate bypasses.
  - **Implications:**
    - Known gaps include `href` in spread props or an object, a namespace import or re-export of `expo-router`, React Native's `Share`, a renamed variable and a computed name.
    - Review covers them.
