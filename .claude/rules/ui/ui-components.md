---
name: ui-components
description: Which shared UI components to reuse instead of building new ones.
paths:
  - "apps/mobile/src/app/**/*.tsx"
  - "apps/mobile/src/components/**/*.tsx"
  - "apps/mobile/src/features/*/components/**/*.tsx"
---

# UI components

- **Decision:** UI is built from the shared components in `apps/mobile/src/components/ui/`: `AppText`, `Button`, `IconButton`, `Screen`, `Card` and `Divider`, `TextField`, `ListRow`, `ConfirmDialog`, `InlineBanner`, `EmptyState`, `ErrorState`, `Loading`, `ConfigError`, `Avatar`, `AvatarStack`, `CategoryChip`, `PriceTag` and `WallCard`.
  - **Why:** Reusing them keeps the design rules (tokens, accessibility) in one place.
  - **Implications:**
    - When something is missing, one of these is extended, or a new shared component is added there, instead of creating a parallel component in a feature.
    - `AppText` takes its style through the `variant` prop, because a `role` prop would clash with React Native's accessibility `role`.

- **Decision:** An idea or plan has one category (gastronomía, aire libre or cultura) and an optional price tag (gratis, $ or $$). (user)
  - **Why:** Price is not a kind of date: a free outdoor plan is both.
  - **Implications:**
    - The types are in `src/domain/category.ts` and `price.ts`, and their icons in `src/theme/icons.ts`.

- **Decision:** `WallCard` shows the author's avatar and name, and a plan's participants as a row of at most five avatars plus "+N", with a spoken label listing all names. (user)
  - **Why:** The row stays compact at any group size.
  - **Implications:**
    - There is no verification badge, because in-person verification was dropped.
    - `WallCard` has an unused `footer` slot, the room for reactions, which come later as their own component.
    - `Avatar` is a placeholder figure until the otter illustration exists.

- **Decision:** Every component file in `components/ui/` has a section in the showcase (`src/features/showcase/`), seen in the development build variant (mine).
  - **Why:** The effect of a token change can be checked on the phone in one place.
  - **Implications:** A test fails when a component file has no section.
