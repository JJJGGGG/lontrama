# Security

Day-to-day rules that follow from the decisions in `project-decisions.md`. The `security-reviewer` agent checks them.

- **From decision:** Only `packages/crypto` imports the crypto library (`project-decisions.md`).
  - **Implications:**
    - Nothing outside `packages/crypto` imports libsodium or implements a crypto primitive (hashing, encryption, key derivation, random key generation); call `packages/crypto`'s functions instead.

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
    - Secrets are kept out by three layers: the deny rules in `.claude/settings.json`, `.gitignore` (every `.env*` except `.env.example`), and gitleaks (added in step 3).
    - The deny rules list env file names explicitly (`.env`, `.env.local`, `.env.*.local`, `.env.development`, `.env.production`, `.env.staging`, `.env.test`), so any new env file name must be added to the list for Read, Edit and Bash.
    - The Read and Edit deny rules don't cover shell commands; the Bash deny patterns catch only the obvious cases (such as `cat .env`), so never read env files through the shell either.
    - New environment variables go into `.env.example` with placeholder values, and nothing secret goes behind the `EXPO_PUBLIC_` prefix, which is inlined into the app bundle.

- **From decision:** Hosting is serverless on AWS with no NAT Gateway; infrastructure is code with AWS CDK (`project-decisions.md`).
  - **Implications:**
    - IAM grants in `infra/` are least privilege: no `*` actions or resources without a stated reason.
    - A new outbound destination (a third-party API, SDK, analytics service or CDN) needs the user's OK first.
