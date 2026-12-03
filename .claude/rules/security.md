# Security

Day-to-day rules that follow from the decisions in `project-decisions.md`. The `security-reviewer` agent checks them.

- **From decision:** Only `packages/crypto` imports the crypto library (`project-decisions.md`).
  - **Implications:**
    - Nothing outside `packages/crypto` imports libsodium or implements a crypto primitive (hashing, encryption, key derivation, random key generation); call `packages/crypto`'s functions instead.
    - Lint enforces the import ban through `no-restricted-imports` (static imports) and `no-restricted-syntax` (dynamic `import()`) in `eslint.config.base.mjs`; any workspace overriding either rule must keep the libsodium ban.

- **From decision:** Everything inside a group is end-to-end encrypted (`project-decisions.md`).
  - **Implications:**
    - API code never receives, stores or logs plaintext group content (cards, threads, reactions, availability, dates, recommendations).
    - Every rule about group content is enforced in the clients, because the server only sees ciphertext.

- **From decision:** Group membership and permission checks live in NestJS guards (`project-decisions.md`).
  - **Implications:**
    - The `security-reviewer` agent flags membership or permission checks in controllers or services, and routes on group data without a guard.

- **From decision:** The server never holds group keys; the planning agent is the only, transient exception (`project-decisions.md`).
  - **Implications:**
    - The agent receives only the user's own data and content from members who turned on the per-group opt-in switch.
    - Agent requests and responses are never stored, logged, traced or sent to analytics.

- **From decision:** Analytics are our own events, and events never include plan content, places or times (`project-decisions.md`).
  - **Implications:**
    - Logs, error messages, traces and analytics events never contain secrets, tokens, keys, PII, request bodies, or plan content, places or times.

- **From decision:** Users must be 18 or older; no user-uploaded photos, no links in threads, and cards accept links only from an allowlist (`project-decisions.md`).
  - **Implications:**
    - Account creation enforces the 18+ rule.
    - No code path accepts user-uploaded images.
    - The sending client blocks non-allowlisted links in cards and any link in threads; the receiving client renders them as plain, non-clickable text.

- **From decision:** Secrets are never in the repo (`project-decisions.md`).
  - **Implications:**
    - Secrets are kept out of Claude Code and the repo by four layers: the `PreToolUse` hook `.claude/hooks/block-env-files.mjs` (blocks file tools on any `.env*` file except `.env.example`), the deny rules in `.claude/settings.json` (env files, signing keys, `~/.aws`, `~/.ssh`), `.gitignore` (`.env` and `.env.*` except `.env.example`, signing keys, credentials files), the gitleaks pre-commit hook `.husky/pre-commit` with `.gitleaks.toml`.
    - The pre-commit hook can be skipped with `--no-verify`, so a gitleaks job in CI and GitHub push protection (a proposed repository setting) are planned.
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

- **Decision:** A limited database user for the app exists before beta 2, when other couples join. (user)
  - **Why:** Until then the app can alter or drop any table.
  - **Implications:**
    - It needs SQL run after a deploy and its own secret, and the function's role then reads that secret instead of the master one.
    - The `react-native-libsodium` re-evaluation below is also due before a release with real users.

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
    - The libsodium import ban in lint covers static imports and dynamic `import('...')` with a literal name, in `.ts` and `.tsx` files; a non-literal `import(name)`, `import x = require(...)` and plain `.js`, `.mjs` and `.cjs` files are left to code review and the `security-reviewer` agent (accepted by Claude, not yet by the user).

- **Decision:** On a device, `wipe` stays a JavaScript `fill(0)` (`packages/crypto/src/sodium.native.ts`), and `react-native-libsodium` is not patched; decided by the user.
  - **Why:** The user judged a patch to the library's C++ a risk whenever the library changes.
  - **Implications:**
    - For the buffer the caller holds, this matches Node: `memzero` in `libsodium-wrappers-sumo` is also a JavaScript loop.
    - Copies made by the JavaScript engine are not zeroed.
    - On a device, the library's C++ copies results out of temporary buffers it doesn't zero.
    - A one-line patch (`sodium_memzero` after the copy in `arrayBufferAsObject`) would zero those temporaries; it needs a way to keep the patch (such as `patch-package`, a new dependency) and a native rebuild.
    - Revisit if upstream pull request #108 of `serenity-kit/react-native-libsodium` (open on 2026-12-02), whose description adds a native `memzero` and byte additional data, is merged and released.

- **Decision:** `react-native-libsodium` 1.7.0 is accepted for the current stage, and is re-evaluated before a release with real users; proposed by Claude and approved by the user.
  - **Why:** The project is at an early, portfolio stage with no real users, although the library has not been audited as far as we know, has a single npm maintainer account, and ships a prebuilt `libsodium` binary that nobody here has verified.
  - **Implications:**
    - Before that release, verify the bundled binary or build it from source, and compare alternative libraries.
    - Before that release, re-check the missing `sodium_init()`, together with verifying the bundled binary; the user decided not to patch it for now.
    - The finding, checked by Claude on 2026-12-02: `react-native-libsodium` 1.7.0 never calls `sodium_init()`, which libsodium's documentation requires before any other call (details in `docs/crypto.md`).
    - The user's reasoning is that the practical risk is low, because `randombytes` initializes itself on first use and all our calls run on the single JavaScript thread.
    - Claude confirmed that self-initialization by disassembly only for the Android x86_64, arm64 and armv7 libraries, not for 32-bit x86 or iOS.
    - Re-check also before libsodium is called from any other thread, such as a worklet or a second JavaScript runtime, because the reasoning doesn't cover that.
    - The library's `toArrayBuffer` copies any input that is a view into a larger buffer, and `wipe` never reaches that copy, so secrets are best passed as whole buffers.
    - The length checks in `wrap.ts` and `envelope.ts` must stay: on a device the C++ subtracts the sealed-box or tag length from the input length without checking it first.
    - The version stays pinned exactly in `packages/crypto/package.json`.

- **From decision:** Only `packages/crypto` imports the crypto library (`project-decisions.md`).
  - **Implications:**
    - The device backend is tested against a fake of `react-native-libsodium` written from its 1.7.0 source (`test-native-fake.ts`), so a version bump needs the fake re-checked against the new source.
    - The device self-check covers that two generated group keys differ and neither is all zeros (not the quality of the randomness), encrypt and decrypt, wrapping and unwrapping a group key, a known-answer fingerprint, decrypting an envelope made in Node, and `wipe` not throwing (not that memory was zeroed).
    - Its fixed values (`self-check-fixtures.ts`) are made-up test keys, never real ones, and are also inside release bundles; accepted by the user.
