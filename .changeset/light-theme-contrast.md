---
"@vttforge/styles": patch
---

Forge light is readable now. Seven tokens get new values under `data-theme="light"` and `data-theme="auto"`: `--vttf-steel`, `--vttf-mint`, `--vttf-gold`, `--vttf-rose` and `--vttf-violet` are darker, `--vttf-ember-glow` is darker than `--vttf-ember`, and `--vttf-text-inverse` is light. Badge text, code colours and primary button text reach 4.5:1 with them. The ember badge and code comments stay below it. If your CSS puts `--vttf-text-inverse` on a fill of its own, check that fill in the light theme. The dark theme does not change.

The arrow on `.vttf-select` is 12px. It had no size and grew to the height of the field.
