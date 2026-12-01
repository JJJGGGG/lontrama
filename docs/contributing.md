# Contributing

## Branches

- **`main`:** the integration branch. Every change reaches it through a pull request; nobody pushes to it directly.
- **`release`:** stable code only. It moves forward when a version ships.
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

- **Pre-push hook:** husky (`.husky/pre-push`) runs `npm run lint`, `npm run typecheck` and `npm test` before every `git push`. `npm install` sets it up.
- **Bypassing the hook:** in an emergency, `git push --no-verify` skips it.
- **CI:** added in a later step; it will run the same checks on every pull request.
