# Contributing

## Branches

- **`main`:** the integration branch. Every change reaches it through a pull request; nobody pushes to it directly.
- **`release`:** stable code only. It doesn't exist yet: it is created at the first release, and moves forward when a version ships.
- **Feature branches:** branch from `main` and name the branch by the kind of change:
  - `feature/…`: new functionality.
  - `fix/…`: bug fixes.
  - `docs/…`: documentation only.
  - `chore/…`: tooling, dependencies, CI, cleanup.

## Flow

1. **Change:** create a branch from `main`, commit, and open a pull request to `main`.
2. **Ship:** open a pull request from `main` to `release`. After it merges, tag the release on `release` (for example `git tag v1.2.0 && git push origin v1.2.0`).
3. **Hotfix:** branch `fix/…` from `release`, open a pull request to `release`, then open a second pull request merging the fix into `main`, so the two branches don't drift apart.

## Checks

- **CI:** `.github/workflows/ci.yml` runs on every pull request to `main` and `release`, as one job named `checks`: `npm ci`, `npm run lint`, `npm run typecheck`, `npm test -- --silent`, `npm run check:release -w @lontrama/mobile` (`docs/build-variants.md`), then a gitleaks scan of the full git history with `.gitleaks.toml`.
- **CodeQL:** `.github/workflows/codeql.yml` analyzes JavaScript and TypeScript on every pull request to `main` and `release` and once a week. Its check is named `Analyze (javascript-typescript)`. GitHub's CodeQL default setup stays off, because it would conflict with this workflow.
- **Required checks:** a pull request merges only when `checks` and `Analyze (javascript-typescript)` pass (see "Branch protection").
- **Dependabot:** `.github/dependabot.yml` opens weekly pull requests for npm (minor and patch updates grouped) and for GitHub Actions.
- **Pre-commit hook:** husky (`.husky/pre-commit`) runs gitleaks on the staged changes and rejects commits in which gitleaks detects a secret. It needs the gitleaks binary; see `docs/security.md`.
- **Pre-push hook:** husky (`.husky/pre-push`) runs `npm run lint`, `npm run typecheck` and `npm test` before every `git push`, the same checks CI runs. `npm install` sets it up.
- **Bypassing the pre-push hook:** in an emergency, `git push --no-verify` skips it. CI still runs the same checks on the pull request, so a broken push still can't merge. Never bypass the pre-commit hook to get past a gitleaks finding; see `docs/security.md`.

## Branch protection

One GitHub ruleset covers `main` and `release`; the repo owner changes it by hand. It already names `release`, so it applies as soon as that branch is created.

- A pull request is required, with 0 approvals.
- The `checks` and `Analyze (javascript-typescript)` checks are required.
- The branch must be up to date with its base before merging.
- Force pushes and branch deletion are blocked.
- Nobody can bypass these rules.
- Merge commits, squash and rebase are all allowed.
- GitHub's "extra approval for unattributed changes" option is on.

## Bumping gitleaks in CI

CI downloads the gitleaks release binary itself, with no third-party action, and checks it against a SHA-256 hardcoded in `ci.yml`. Dependabot can't bump this, so it is manual:

1. Change `GITLEAKS_VERSION` in `.github/workflows/ci.yml`.
2. Open the release page, `https://github.com/gitleaks/gitleaks/releases/tag/v<version>`, download `gitleaks_<version>_checksums.txt`, and copy the SHA-256 on the `gitleaks_<version>_linux_x64.tar.gz` line into `GITLEAKS_SHA256`.
3. Open a pull request; the `checks` job fails if the hash doesn't match the download.
4. Update the tested version in `docs/security.md` if it changed.

## Full-history scan

The CI scan reads the whole git history (`fetch-depth: 0`). When it gets slow, switch pull requests to the PR-range variant that is commented out under it in `ci.yml`, and add a weekly scheduled workflow that keeps the full-history scan.
