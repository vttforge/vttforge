---
'@vttforge/cli': patch
---

`vttforge audit` now reports a `system.`-prefixed `htmlFields` path as HIGH under rule 004. The server adds `system.` itself, so such an entry matches nothing and the HTML is stored unsanitized. Write the path relative to `system`: `"biography"`, not `"system.biography"`. The same goes for the keys of `filePathFields`, and for both lists in a `template.json`. Rule 004 no longer recommends the prefixed form.

New rule `VTTF-AUDIT-023` flags `new Dialog(` and `Dialog.confirm`, `Dialog.prompt` and `Dialog.wait` (the Application v1 class, removed in v16). The remediation text of rules 005, 006 and 014 is corrected: Active Effects have an `initial` and a `final` phase, `migrateData` takes `(source, options)` and returns `super.migrateData(source, options)`, and assigning an array to `CONFIG.statusEffects` replaces the whole palette.

`vttforge migrate` no longer renames a `rollMode` inside `messageOptions`. `Combat#rollInitiative` ignores `messageOptions.messageMode`, so the rename turned a GM-only roll public. The key stays, still works with a warning, and the report says where to move it. The status effects note now says that core conditions stay. `--data-models` carries `htmlFields`, `filePathFields` and `gmOnlyFields` per type and lists every inferred `HTMLField` path, so the generated project passes rule 004.
