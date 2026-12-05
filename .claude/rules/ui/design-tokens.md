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
- **Decision:** Components never contain literal colors, font sizes, spacing or radii; they take them from `@/theme`.
  - **Why:** The UI used to have hard-coded values scattered across screens, and tokens make every change happen in one place.
  - **Implications:**
    - Colors are in `src/theme/colors.ts`, other values in `src/theme/tokens.ts`, and the icons that carry meaning in `src/theme/icons.ts`.
    - A missing value is added as a new role in `apps/mobile/src/theme/` first, keeping the scales small.
    - In `.tsx` files outside `src/theme/`, tests excepted, lint rejects literal colors, non-zero numeric sizes and directly assigned font values (`scripts/lint-bans.js`); the rest, such as string sizes, a font weight in a ternary, a value held in a variable or a style object in a `.ts` file, is left to review (mine).

- **Decision:** UI reads colors and elevation only through `useTokens()` from `@/theme`; there is only a light color set for now. (user)
  - **Why:** Dark mode can then be added with a second color set and no component changes.
  - **Implications:**
    - Color-dependent styles are built inside the component; sizes and type roles are plain imports and can sit in `StyleSheet.create`.
    - `@/theme` doesn't export the color sets, and lint rejects importing `@/theme/colors`; tests may import it.
    - The Paper and navigation themes are functions of a color set.
    - Dark mode also needs `userInterfaceStyle` in `app.json` and a native rebuild.

- **Decision:** Colors are named by their role (for example `color.text.secondary`), never by their appearance.
  - **Why:** Role names stay correct when the palette changes.
  - **Implications:** A new role is added to `colorSchemes` in `src/theme/colors.ts` and to the pairs in `src/theme/contrast.test.ts`.
- **Decision:** Spacing uses a 4pt scale.
  - **Why:** A single base unit keeps gaps and alignments consistent across screens.
  - **Implications:** The scale is accessed with brackets, `space[4]`, because `space.4` is a syntax error.
- **Decision:** The font is the `fontFamily` token in `src/theme/tokens.ts`, which is unset, so text uses the system fonts (SF Pro on iOS, Roboto on Android). (user)
  - **Why:** System fonts look native and need no download, and a later font is then named in one place.
  - **Implications:**
    - Components never set `fontFamily`; the type roles and the Paper theme take it from the token.
    - A custom font also needs its files and a loading step (`apps/mobile/CLAUDE.md`).

- **Decision:** Changing the look of the app means editing token values; a new layout still means editing components, and there are no per-component tokens. (user)
  - **Why:** One shared set of roles is enough until a visual identity shows otherwise.

- **Decision:** The visual identity is not chosen yet; the token files hold placeholder values: a grey scale and one blue primary (mine).
  - **Why:** The components need a theme to render, and the real values come with the identity work.
