---
"@vttforge/testing": patch
---

`startFoundryContainer()` starts current Foundry v14 builds again. Foundry now refuses the licence form when the request does not name its own origin, so the start timed out after five minutes. The harness sends the origin. If Foundry refuses the form for another reason, the start fails at once and prints what Foundry answered.
