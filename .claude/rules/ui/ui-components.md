---
name: ui-components
description: Which shared UI components to reuse instead of building new ones.
paths:
  - "apps/mobile/src/app/**/*.tsx"
  - "apps/mobile/src/components/**/*.tsx"
  - "apps/mobile/src/features/*/components/**/*.tsx"
---

# UI components

- **Decision:** UI is built from the shared components in `apps/mobile/src/components/ui/`: today `AppText`, `Button`, `Screen` and `ConfigError`.
  - **Why:** Reusing them keeps the design rules (tokens, accessibility) in one place.
  - **Implications:**
    - When something is missing, one of these is extended, or a new shared component is added there, instead of creating a parallel component in a feature.
    - `AppText` takes its style through the `variant` prop, because a `role` prop would clash with React Native's accessibility `role`.
