---
"@vttforge/styles": patch
---

Forge light is readable now. Seven tokens get new values under `data-theme="light"` and `data-theme="auto"`: `--vttf-steel`, `--vttf-mint`, `--vttf-gold`, `--vttf-rose` and `--vttf-violet` are darker, `--vttf-ember-glow` is darker than `--vttf-ember`, and `--vttf-text-inverse` is light. Badge text, code colours and primary button text reach 4.5:1 with them. The ember badge and code comments stay below it. The dark theme does not change.

Three things to check in your own CSS under the light theme: a fill that carries `--vttf-text-inverse`, a fill or border that uses a signal colour, and a dark theme class that does not set the signal colours. That class now inherits the darker ones, so set them in it.

The arrow on `.vttf-select` is 12px. It had no size and grew to the height of the field.
