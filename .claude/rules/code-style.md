---
paths:
  - "apps/*/src/**"
  - "packages/*/src/**"
  - "apps/mobile/app/**"
  - "apps/mobile/variants/**"
  - "infra/**/*.ts"
---
# Code style

## One function, one job
- A function's name describes everything it does without "and". If it needs "and", split it.
- Pure functions compute. Thin functions at the edges do I/O and call them.
- No boolean flag parameters that switch behavior (save(m, true)). Write two functions.
- At most 4 parameters. Group the rest in an object.
- Early returns over nested ifs.

## Testable by design
- Dependencies are parameters: repositories, other services, the clock (now: () => Date), ids (newId: () => string). Never call new Date() or generate ids inside domain logic.
- Every new or changed function with logic gets a test in the same change, next to it.
- Services are tested with an in-memory fake of their repository, never with ORM mocks.
- Mobile: component tests live next to the component; `apps/mobile/__tests__/` is for screen-level flows that render routes (lint rejects component imports there). Screen tests mock at the edges (native modules, the API client, injected services), not our own components.

## Changing code
- Change the existing function. No parallel V2 versions, flags or copies.
- Delete what your change made obsolete in the same edit.
- If a change would give a function a second job, split it first, then change it.
- Comments explain why, never what changed.
