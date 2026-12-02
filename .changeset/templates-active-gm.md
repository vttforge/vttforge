---
"@vttforge/cli": patch
---

The system templates run migrations on the active Gamemaster's client. They checked `isGM`, which is true on every Gamemaster's client at once.

The TypeScript templates ask for `@vttforge/types` 0.12, which this release brings.
