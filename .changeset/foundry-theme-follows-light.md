---
'@vttforge/styles': patch
---

`data-theme="foundry"` now follows Foundry's light theme. Before, a sheet under Foundry's light theme showed dark text from Foundry on Forge dark surfaces, because the surface, border and font tokens read four Foundry variables that are empty on an ApplicationV2 window in v14. Text, muted text and the body and mono fonts still come from Foundry. Surfaces, borders, faint text, accents, signal colours and `--vttf-text-inverse` come from the Forge light palette when the nearest `theme-light` or `theme-dark` mark above the element is light, and from Forge dark otherwise. A dark application inside a light body is dark. The attribute can sit on the application element or inside it. With no mark, the result is Forge dark.

`--vttf-font-body` under `data-theme="foundry"` reads `--font-body` instead of `--font-primary`, so the sheet gets Foundry's body font.
