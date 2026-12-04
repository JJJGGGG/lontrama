---
name: expo
description: Expo SDK version, and when to read its versioned docs.
paths:
  - "apps/mobile/**"
---

# Expo

- **Decision:** The app uses Expo SDK v58, the same as Zeogloo.
  - **Why:** It is the SDK the project's other app already targets, and the project pins one version per dependency across repos.
  - **Implications:**
    - v58 may be newer than an agent's training data, so when an Expo API fails with a type or runtime error, the agent reads the matching page in https://docs.expo.dev/versions/v58.0.0/.
    - The app runs as a development build (`expo run:android`, with `expo-dev-client`), not in Expo Go (Claude's wording; Expo Go was not re-tested after removing the other native module).
