---
name: react-compiler
description: React Compiler is on; patterns its lint requires (Animated.Value creation, no setState in effects).
paths:
  - "apps/mobile/src/**/*.tsx"
  - "apps/mobile/variants/**/*.tsx"
---

# React Compiler

- **Decision:** The app uses React Compiler (`app.json` → `experiments.reactCompiler: true`) and its lint rules.
  - **Why:** It memoizes components automatically, so there is no manual `useMemo`/`useCallback` to maintain.
  - **Implications:**
    - `Animated.Value`s are created with `useState(() => new Animated.Value(x))`, not with `useRef(...).current`, because the lint rejects reading refs during render.
    - `setState` is never called synchronously inside an effect; the component is remounted with a `key` or split into a separate component instead.
