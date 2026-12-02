# Security: handling secrets

The rules themselves are in `.claude/rules/security.md`. This page explains how to work with them.

## Where secrets live

- **Local development:** a `.env` file copied from `.env.example`. It holds development values only, never a production credential. `.gitignore` keeps it out of commits.
- **Deployed environments:** AWS SSM Parameter Store or Secrets Manager. The Lambdas read them at runtime, and CDK code refers to them by name, never by value.
- **AWS access:** SSO sessions in `~/.aws`, outside the repo. No long-lived access keys.
- **The repo:** no secrets, ever. `.env.example` holds placeholders only, in the form `change-me` or `<some-name>`. Nothing secret goes behind the `EXPO_PUBLIC_` prefix, because it is inlined into the app bundle.

## Layers that keep secrets out of the repo

1. **`.gitignore`:** env files except `.env.example`, signing keys and certificates (`*.pem`, `*.key`, `*.p8`, `*.p12`, `*.jks`, `*.keystore`, `*.mobileprovision`), credentials files, and `cdk.out/`.
2. **gitleaks pre-commit hook (`.husky/pre-commit`):** scans the staged changes before every commit and rejects the commit if it finds a secret. If gitleaks isn't installed, or resolves to a copy inside `node_modules`, the hook blocks the commit.
3. **gitleaks config (`.gitleaks.toml`):** the default gitleaks rules, a rule for passwords in Postgres URLs, and an allowlist for the exact placeholder values only. The allowlist applies to every file, because gitleaks can't scope it to `.env.example` without skipping that whole file.
4. **Claude Code guardrails:** the env-file hook and the deny rules in `.claude/settings.json` (see `.claude/rules/security.md`).

## Installing gitleaks

The hook uses the gitleaks binary, not an npm package. It is tested with **8.30.1**, which is also the minimum: older versions may not read the `[[allowlists]]` table in `.gitleaks.toml`. The hook doesn't check the version.

- Download the release for your platform from <https://github.com/gitleaks/gitleaks/releases> and put `gitleaks` on your `PATH`, or
- `go install github.com/zricethezav/gitleaks/v8@v8.30.1`.

Check it with `gitleaks version`.

## Limits

- `git commit --no-verify` and `HUSKY=0` skip the hook. Don't use them to get past a finding.
- To close that gap, two layers are in place or planned:
  - The gitleaks scan in CI (`checks` job), which catches commits that skipped the hook once a pull request to `main` or `release` is opened. It scans the full history; see `docs/contributing.md`. It runs only on pull requests, so the secret is already on the remote by then; push protection is still needed.
  - GitHub secret scanning with push protection. This is a proposed repository setting; the repo owner turns it on.
- gitleaks finds known token formats and high-entropy strings. A short or low-entropy password can get through, so the first layer is still not putting secrets in the repo.

## False positives

If gitleaks flags something that isn't a secret (a test fixture, a hash), add the finding's fingerprint to `.gitleaksignore` and note why in the commit message. Don't widen the allowlist in `.gitleaks.toml` for a single finding. Both files need a security review.

## If a secret leaks

A secret that reached a commit counts as leaked, even if the commit was never pushed. Once pushed to this public repo, assume it has been copied.

1. **Rotate first.** Revoke or rotate the credential where it was issued (AWS, Google, Apple, the database). Rewriting history doesn't un-leak it.
2. **Check for misuse.** Look at the provider's logs (for AWS, CloudTrail) for activity since the leak.
3. **Clean the history.**
   - Not pushed yet: amend or reset the commit locally.
   - Already pushed: remove it with `git filter-repo` (for example `--replace-text`) on a fresh clone. The rewrite needs a force push, which only the repo owner does, lifting branch protection on `main` or `release` for the rewrite if needed; nobody else runs `git push --force`.
   - Contact GitHub Support every time: commits referenced by pull requests or forks stay reachable until they remove them.
   - Every collaborator re-clones afterwards instead of pulling, so an old clone can't push the secret back.
4. **Prevent a repeat.** If gitleaks missed it, add a rule to `.gitleaks.toml` and check it without committing, for example with `echo '<fake value>' | gitleaks stdin --config .gitleaks.toml`.
