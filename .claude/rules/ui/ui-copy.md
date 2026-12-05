---
name: ui-copy
description: All UI text goes through i18n (es source, en must match); icons instead of emoji.
paths:
  - "apps/mobile/src/app/**/*.tsx"
  - "apps/mobile/src/components/**/*.tsx"
  - "apps/mobile/src/features/*/components/**/*.tsx"
  - "apps/mobile/src/i18n/**"
---

# UI copy

- **Decision:** All UI copy, including accessibility labels, goes through `apps/mobile/src/i18n` with `useT()`, and is never hard-coded.
  - **Why:** The app is available in Spanish and English, and hard-coded strings can't be translated.
  - **Implications:**
    - `es.ts` is the source, and `en.ts` must have the same keys.
    - The showcase's sample copy is the exception: it is in `src/features/showcase/sample-text.ts`, so it never ships. (user)
- **Decision:** The UI uses icons, never emoji.
  - **Why:** Icons follow the design system's colors and sizes, while emoji render differently on each platform.
- **Decision:** The configuration error screen shows the fixed English `reason` from `src/config/env.ts` untranslated, under a translated title and hint (mine).
  - **Why:** The reason is a developer diagnostic for a misconfigured `.env`, which an end user never sees in a correctly built app.
