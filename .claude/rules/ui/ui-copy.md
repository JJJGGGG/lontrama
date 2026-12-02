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
  - **Implications:** `es.ts` is the source, and `en.ts` must have the same keys .
- **Decision:** The UI uses icons, never emoji.
  - **Why:** Icons follow the design system's colors and sizes, while emoji render differently on each platform.
