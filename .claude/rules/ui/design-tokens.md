---
name: design-tokens
description: Styling approach, design tokens (color, type, spacing, radius) for UI code and the theme.
paths:
  - "apps/mobile/src/app/**/*.tsx"
  - "apps/mobile/src/components/**/*.tsx"
  - "apps/mobile/src/features/*/components/**/*.tsx"
  - "apps/mobile/src/theme/**"
---

# Design tokens

- **Decision:** All UI is styled with `StyleSheet.create` plus react-native-paper (MD3), and no other styling library is added.
  - **Why:** One styling approach keeps the screens consistent and the design system in one place.
- **Decision:** Components never contain literal colors, font sizes, spacing or radii; they import them from `@/theme` (`color`, `type`, `space`, `radius`, `elevation`, `minTouchTarget`).
  - **Why:** The UI used to have hard-coded values scattered across screens, and tokens make every change happen in one place.
  - **Implications:** A missing value is added as a new role in `apps/mobile/src/theme/` first, keeping the scales small.
- **Decision:** Colors are named by their role (for example `color.text.secondary`), never by their appearance.
  - **Why:** Role names stay correct when the palette changes.
  - **Implications:** New roles are added to `colorSchemes.light` in `src/theme/colors.ts`, keyed by scheme so a dark theme can be added later.
- **Decision:** Spacing uses a 4pt scale.
  - **Why:** A single base unit keeps gaps and alignments consistent across screens.
  - **Implications:** The scale is accessed with brackets, `space[4]`, because `space.4` is a syntax error.
- **Decision:** Text uses the system fonts (SF Pro on iOS, Roboto on Android).
  - **Why:** System fonts look native, need no download, and support Dynamic Type and font scaling.
  - **Implications:** `fontFamily` is never set.
- **Decision:** The color palette and the brand direction are not chosen yet; `src/theme/colors.ts` holds neutral placeholder values for each role (mine).
  - **Why:** The scaffold needs a theme to render, and the real values come with the design step.
  - **Implications:** Filling the palette later changes only `src/theme/`, because components use roles.
