---
"@vttforge/cli": patch
---

`vttforge migrate` no longer breaks a file where `CONFIG.statusEffects = [...]` has no semicolon. It looked for the next `;` and took the following statement into the loop it wrote.
