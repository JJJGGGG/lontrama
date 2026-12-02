---
paths:
  - "packages/contracts/**"
  - "apps/*/src/**"
---
# Contracts

- **Decision:** Every endpoint's response, and its request if it takes params, query or body, is defined in `packages/contracts` first, then used by the API and the app.
  - **Why:** One definition of each shape keeps the API and the app in step, and a schema change fails the type check of every workspace that uses it.
  - **Implications:**
    - The API and the app import the schemas and their inferred types from `@lontrama/contracts`; they don't redefine request or response shapes.
    - An endpoint that takes no input, such as `GET /health`, has no request schema.
    - Nothing outside `packages/contracts` becomes a source of truth for a shape.

- **Decision:** `packages/contracts` is pure TypeScript: its only imports are `zod` and relative paths, with no Node, React, NestJS or `@lontrama/*` imports.
  - **Why:** The app (React Native) and the API (Node) both consume it, so it can't depend on either runtime.
  - **Implications:**
    - Lint enforces the import allowlist in `packages/contracts/eslint.config.mjs`.
    - Workspaces consume the package from `src/index.ts`, with no build step (my choice, not yours).

- **Decision:** Response schemas strip unknown keys and are not strict. A response can gain fields, but never lose or change one without a new version.
  - **Why:** Old app versions stay installed for months, and a strict schema in an old client would reject every response that gained a field.
  - **Implications:**
    - API-side request schemas may be strict, because the server controls what it accepts.
