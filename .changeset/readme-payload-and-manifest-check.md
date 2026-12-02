---
"@vttforge/core": patch
"@vttforge/vite-plugin": patch
---

The READMEs name two things they left out: `registerSocket` checks a payload against the shape you declare, and the Vite plugin warns about files the manifest lists and `dist/` does not hold.
