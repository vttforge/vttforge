# @vttforge/cli

## 0.18.11

### Patch Changes

- ce029bd: `vttforge migrate` no longer breaks a file where `CONFIG.statusEffects = [...]` has no semicolon. It looked for the next `;` and took the following statement into the loop it wrote.

## 0.18.10

### Patch Changes

- 150f05b: `vttforge audit` now reports a `system.`-prefixed `htmlFields` path as HIGH under rule 004. The server adds `system.` itself, so such an entry matches nothing and the HTML is stored unsanitized. Write the path relative to `system`: `"biography"`, not `"system.biography"`. The same goes for the keys of `filePathFields`, and for both lists in a `template.json`. Rule 004 no longer recommends the prefixed form.
  
  New rule `VTTF-AUDIT-023` flags `new Dialog(` and `Dialog.confirm`, `Dialog.prompt` and `Dialog.wait` (the Application v1 class, removed in v16). The remediation text of rules 005, 006 and 014 is corrected: Active Effects have an `initial` and a `final` phase, `migrateData` takes `(source, options)` and returns `super.migrateData(source, options)`, and assigning an array to `CONFIG.statusEffects` replaces the whole palette.
  
  `vttforge migrate` no longer renames a `rollMode` inside `messageOptions`. `Combat#rollInitiative` ignores `messageOptions.messageMode`, so the rename turned a GM-only roll public. The key stays, still works with a warning, and the report says where to move it. The status effects note now says that core conditions stay. `--data-models` carries `htmlFields`, `filePathFields` and `gmOnlyFields` per type and lists every inferred `HTMLField` path, so the generated project passes rule 004.
- e45e328: The system templates run migrations on the active Gamemaster's client. They checked `isGM`, which is true on every Gamemaster's client at once.
  
  The TypeScript templates ask for `@vttforge/types` 0.12, which this release brings.

## 0.18.9

### Patch Changes

- 2609f3f: The character sheet in the system templates no longer prints a version in its footer. It said `@vttforge/styles · v0.2` whatever version the project had installed.

## 0.18.8

### Patch Changes

- 5ba1131: The scaffold templates pinned `packageManager: pnpm@11.25.0` and
  `pnpm/action-setup@v4`, both a major version behind current pnpm (12.4.1)
  and the action VTTForge's own CI already runs (`@v6`). A project scaffolded
  today inherited both stale pins. Bumped all four templates
  (`system-ts`, `system-js`, `module-ts`, `module-js`) to match.
- 39ca019: READMEs led with `pnpm add`/`pnpm create` even though VTTForge's own
  toolchain has run on Bun since the pnpm-to-bun migration. Every install
  and scaffold example now leads with `bun`; the CLI's multi-package-manager
  detection stays real and unchanged, `pnpm`/`npm`/`yarn` still work and are
  listed as alternatives where they were already shown that way.

## 0.18.7

### Patch Changes

- 9b091fc: The `system-ts` and `module-ts` templates pin `@vttforge/types` to `^0.11.0`.
  On a 0.x line a caret pins the minor, so the old pin would scaffold a project
  that cannot resolve the version this release publishes.

## 0.18.6

### Patch Changes

- 7f2a3e2: The `system-ts` and `module-ts` templates pin `@vttforge/types` to `^0.10.0`.
  On a 0.x line a caret pins the minor, so the old pin would scaffold a project
  that cannot resolve the version this release publishes.

## 0.18.5

### Patch Changes

- e781741: The `system-ts` and `module-ts` templates pin `@vttforge/types` to `^0.9.0`. On
  a 0.x line a caret pins the minor, so the old pin would scaffold a project that
  cannot resolve the version this release publishes.

## 0.18.4

### Patch Changes

- d08cd15: The `system-ts` and `module-ts` templates pin `@vttforge/types` to `^0.8.0`. On
  a 0.x line a caret pins the minor, so the old pin would scaffold a project that
  cannot resolve the version this release publishes.

## 0.18.3

### Patch Changes

- 762ce7c: The templates now pin `@vttforge/types` at `^0.7.0`. On a 0.x line a caret pins the minor, so the old `^0.6.0` would scaffold a project that cannot resolve the types this release publishes.

## 0.18.2

### Patch Changes

- dbd991a: The TypeScript templates pin `@vttforge/types` at `^0.6.0`.
  
  On a 0.x line a caret pins the minor, so the old `^0.5.0` would scaffold a
  project that cannot resolve the version this release publishes.

## 0.18.1

### Patch Changes

- 6957129: The scaffold templates declare `packageManager` and stop pinning a pnpm
  version in the release workflow.
  
  `pnpm/action-setup` refuses to run when a `version` input and a
  `packageManager` field both name a pnpm version. The templates set the input
  and left the field out, so a project that later added `packageManager`, which
  is what Corepack asks for, broke its own release workflow with `Multiple
  versions of pnpm specified`. The manifest field is now the one source.

## 0.18.0

### Minor Changes

- 9ae404a: Five fixes found by building a module on the SDK from scratch, outside this
  repo.
  
  **The TypeScript templates type the Foundry globals.** `foundry-globals.ts`
  declared `game`, `CONFIG`, `Hooks`, `ui` and `foundry` as `any`, and its
  comment said `@vttforge/types` was still to come. It shipped. The file is now
  `foundry-globals.d.ts`, where an ambient declaration belongs, and it imports
  from `@vttforge/types`. `foundry.*` is narrowed to the members the template
  reaches for rather than widened to `any`, because a typo in a namespaced path
  is the kind of mistake that only shows up at runtime. The entry point no
  longer imports the file: a `.d.ts` is picked up by `include`.
  
  **Breaking for a scaffolded project you have already edited.** Typed globals
  report mistakes the `any` declarations accepted. Delete
  `scripts/foundry-globals.ts`, take the new `.d.ts`, and drop the
  `import './foundry-globals.js';` line from your entry point.
  
  **`create-vttforge` forwards every flag `vttforge init` takes.** It carried
  four, so `--id`, `--title`, `--description`, `--author`, `--license` and
  `--yes` were unreachable through `npm create vttforge`, which is the entry
  point most people use. A scaffold came out holding the template's placeholder
  description.
  
  **`vttforge lint` stops reporting `noThisInStatic`.** ApplicationV2 calls an
  action handler with `this` bound to the instance even though the handler is
  declared static, which is how Foundry's own documentation writes it. The
  rule's suggested fix compiles and then fails at runtime.
  
  **`vttforge audit` no longer reads a TypeScript member signature as a bare v13
  global.** `renderTemplate(path: string, context: unknown): Promise<string>`
  inside an `interface` declares the namespaced member; rule 019 called it a use
  of the removed alias. A call in a ternary is still flagged.
  
  **The release workflow the templates ship matches the Node and pnpm the
  templates require.** It ran Node 22 and pnpm 10 against an `engines.node` of
  `>=26`.
  
  The scaffold templates pin `@vttforge/cli` at `^0.18.0` and add
  `@vttforge/types` at `^0.5.0`, the versions this release publishes. A caret
  pins the minor on a 0.x line.

### Patch Changes

- fef514a: The plugin writes the `manifest` and `download` URLs into the built manifest.
  
  `vttforge build` emits `dist/` and zips it in one step, so a release workflow
  that patched `dist/module.json` afterwards shipped a zip holding the unpatched
  manifest. The templates worked around it by calling `vite build` directly,
  patching the JSON with an inline `node -e`, and zipping by hand.
  
  Two options, `manifestUrl` and `downloadUrl`, each falling back to
  `VTTFORGE_MANIFEST_URL` and `VTTFORGE_DOWNLOAD_URL` so a workflow sets them
  without editing the Vite config. `{version}` in the download URL is replaced
  with the version being built. Neither given, the source manifest is left
  alone.
  
  The release workflow the templates ship now runs `pnpm build` with those two
  variables set, and the three-step dance is gone.
  
  `vttforge audit` rule 020 knows that `vttforge build` writes the zip itself,
  from `dist/`, so a workflow naming that zip is not shipping the checkout. A
  workflow that runs a plain `vite build` and then zips the source tree is still
  a HIGH finding.
- c34b8ca: The scaffold templates pin `@vttforge/core` at `^0.20.0`, the version the
  pending release publishes. On a 0.x line a caret pins the minor, so the old
  `^0.19.0` would scaffold a project that cannot resolve the core it is written
  against.

## 0.17.2

### Patch Changes

- 712edb3: Point the scaffold templates at `@vttforge/core` 0.19, and use the document
  types it ships. The TypeScript templates no longer hand-write an interface for
  their own actor or item: they pass the schema to the sheet factory
  (`BaseActorSheet<CharacterActor>()`) and read `this.document` straight.

## 0.17.1

### Patch Changes

- 11bf7b5: Document what a module gets. The package READMEs list `registerSocket`,
  `moduleApi`, `convertSubTypes` and `inject`, which shipped without reaching
  any of the places a reader looks first. The core README still named
  `SystemConfig`, renamed two releases ago. The CLI README's audit list was
  missing the rule for socket use with no `"socket": true` in the manifest.

## 0.17.0

### Minor Changes

- eb61b51: A call that used to succeed now exits 1. `vttforge init` refuses a flag it
  does not know and a value it does not accept, instead of carrying on. A script
  or a CI job passing either one starts failing on upgrade, which is the point:
  it was not doing what it asked for.
  
  Two ways to lose. An unknown flag was collected and ignored, so
  `vttforge init app --template module-ts` exited 0 and scaffolded a system: the
  flag does not exist, and nothing said so. A known flag with an unrecognised
  value fell back to the default, so `--type modul` also produced a system, with
  `system.json` and every system template file in it. Both surface much later,
  usually in Foundry.
  
  `--type` and `--lang` now list what they take, in the error and in `--help`.
  An unknown flag names itself and the command's real flags. Both exit 1 and
  write nothing. Every command carries the unknown-flag check, not only `init`.
  
  `vttforge migrate` had the same fallback on `--style` and `--lang`, where a
  typo wrote the wrong kind of file. Both are checked now too.
  
  `create-vttforge` does the same. It used to skip unknown flags on purpose, to
  keep the create flow from crashing; the cost was a scaffold that silently
  ignored what was asked for.
  
  The project templates pin `@vttforge/cli` by minor, so they move to the
  release that carries this.

## 0.16.0

### Minor Changes

- 3c56de9: `vttforge audit` gains VTTF-AUDIT-022: source that talks on the package socket
  channel while the manifest has no `"socket": true`.
  
  Foundry opens the `module.<id>` / `system.<id>` channel only for a package that
  declares the flag. Without it `emit` returns without throwing, the message
  never leaves the client, and nothing is logged. The listener on the other
  machine is bound and correct and never fires, so the search goes to the
  handler, the payload and the user permissions, and the manifest is the last
  place anyone looks.
  
  The rule wants the package channel. Core events ride the same socket under
  their own names and need no flag, so `game.socket.on('userActivity', ...)` on
  its own is not a finding. A file that names `module.<id>` or `system.<id>`, or
  that calls `registerSocket`, is. Calls quoted in comments are skipped.
  
  The project templates pin `@vttforge/cli` by minor, so they move to the
  release that carries the rule.

### Patch Changes

- 14b29cc: Point the project templates at the `@vttforge/core` minor that carries
  `inject()`. On a 0.x line a caret pins the minor, so the old pin would have
  scaffolded a project that cannot see it.
- 86b64fa: Point the project templates at the `@vttforge/core` minor that carries the
  `api` option and the module-api helpers. On a 0.x line a caret pins the minor,
  so the old pin would have scaffolded a project that cannot see them.
- ac59e0a: Point the project templates at the `@vttforge/core` minor that renames
  `SystemConfig` to `PackageConfig`, and switch the scaffolded code to the new
  name. On a 0.x line a caret pins the minor, so the old pin would have
  scaffolded a project that cannot resolve it.
- a5623a0: Point the project templates at the `@vttforge/core` minor that carries
  `registerSocket()`. On a 0.x line a caret pins the minor, so the old pin would
  have scaffolded a project that cannot see the new API.
- 7e77931: Point the project templates at the `@vttforge/core` minor that carries
  `convertSubTypes()`. On a 0.x line a caret pins the minor, so the old pin would
  have scaffolded a project that cannot see it.

## 0.15.3

### Patch Changes

- 6ad9da6: Audit rule 007 reads `resourceField()` from `@vttforge/core` as a `{ value, max }` field, at the top level or nested in a SchemaField, so a system using it is not flagged. The scaffold templates pin `@vttforge/core` at the version this release publishes.
- e5567cb: The scaffold templates pin `@vttforge/core` at the version this release publishes.
- e5567cb: The scaffold templates pin `@vttforge/core` at the version this release publishes.

## 0.15.2

### Patch Changes

- 12aae87: The scaffold templates pin `@vttforge/core` at the version this release publishes.
- 1b42a83: The scaffold templates pin `@vttforge/core` and `@vttforge/styles` at the versions this release publishes.
- 12aae87: The scaffold templates pin `@vttforge/core` at the version this release publishes.

## 0.15.1

### Patch Changes

- 27812a5: Audit rule 004 accepts an `HTMLField` or `FilePathField` that `template.json` declares at the document level for a type it lists: while the file exists the server copies that block onto every listed type, so the path is declared. A system generated with a `template.json` no longer gets one finding per rich field.

## 0.15.0

### Minor Changes

- 665c148: `vttforge migrate --strict` exits 1 when the run leaves anything that needs a decision, for CI. With `--write`, every file is now rewritten in memory before the first one is written, so a run that throws on one file leaves the tree untouched. A one-line manifest no longer breaks when `"type"` is inserted after `"id"`. The JSON report's `dataModels` and `sheets` blocks gain a `decisions` list next to `notes`: `notes` say what happened, `decisions` what still needs a hand, and only the second fails `--strict`.

## 0.14.1

### Patch Changes

- 66f86d3: Fixes found by running `vttforge migrate` end to end on a v13 system: `--data-models` now spreads a `base` template when the file defines one; `--sheets` awaits the `super._prepareContext` it writes for a sync `getData`, drops `{ async: false }` from `enrichHTML` and awaits the call, and moves a `new Dialog` opened from a render listener to `DialogV2` like one opened from a click. Audit rule 007 accepts a `{ value, max }` field declared in a shared schema fragment. The note about a root `<form>` now says to make it a `<div>`, since a part has to render one element.
- f8ecf14: Plainer wording in the READMEs, the scaffolded project READMEs and the default messages of the `VTTF-NNNN` errors. No code change.

## 0.14.0

### Minor Changes

- 669be2c: `vttforge migrate --sheets` covers the rest of Application v1: `new Dialog({...}).render(true)` becomes `DialogV2.wait({...})` with the buttons as a list and the callbacks on the `(event, button, dialog)` signature, `Dialog.prompt` becomes `DialogV2.prompt` (the `yes`, `no` and `close` callbacks of `Dialog.confirm` and `new Dialog` move to the V2 signature too, and `rejectClose` is kept when written), `enrichHTML(x, { async: true })` loses the dead option, and a `FormApplication` or `Application` class gets its `.v2` file on `HandlebarsApplicationMixin(ApplicationV2)`, with `_updateObject` turned into the static form handler. What cannot be read stays as written with a `TODO(migrate)` line: a `new Dialog` without `buttons`, a second `tabs` entry, an `_onDropItem` on an item sheet. The report reminds you to run `vttforge audit` on the generated files. `vttforge audit` rule `VTTF-AUDIT-021` (HIGH) flags a template that calls `{{select}}`, `{{#select}}` or `{{colorPicker}}`, all removed in v14; the reported line stays right past a multi-line Handlebars comment.

## 0.13.0

### Minor Changes

- de3671e: `vttforge audit` rule `VTTF-AUDIT-020` (HIGH): a release workflow that zips the checkout of a project that builds to `dist/`, or builds and then zips the source tree. The published package has no entry file and no world starts on it, and nothing says so until a player installs it. `vttforge migrate` reports the same workflow as needing a decision, since the rewrite is what moves a project onto the build.
- 2a8e892: `vttforge migrate --sheets`: next to each Application v1 sheet class (`ActorSheet`, `ItemSheet`), write a file with the same class on `BaseActorSheet` / `BaseItemSheet`. `defaultOptions`, `tabs`, `dragDrop` and `template` become the V2 statics, `getData` becomes `_prepareContext`, each `html.find(sel).click(handler)` becomes an `actions` entry with the handler on the `(event, target)` signature, other events move to `_onRender`, the drop handlers take the resolved document, and the jQuery idioms with a DOM equivalent are rewritten. What cannot be decided is a `// TODO(migrate)` line, listed in the report. The templates the class names get the `data-action` and tab attributes the new class reads. Preview by default; `--write` writes the new files and the template edits and never touches the original class.

## 0.12.0

### Minor Changes

- 3e57887: `vttforge lint`: Biome over the project, then the v14 audit. Biome ships as a dependency of the CLI with `lint/vttforge-biome.json`, so a scaffolded project lints and formats without installing or configuring anything; a `biome.json` at the project root replaces the shipped config. `--fix` writes the safe fixes and formats, `--no-audit` skips the audit, `--strict` makes any audit finding fail. The templates gain `lint` and `format` scripts that call it.

## 0.11.0

### Minor Changes

- 5aae89d: `vttforge migrate --data-models` writes a data model per `template.json` type: one class per type, one function per shared template that the types spread, the `documentTypes` block for the manifest and the registration for `init`. `--style plain` needs nothing installed; `--style sdk` builds on `@vttforge/core`. What it guessed (empty arrays, nulls, a template a type lists that is not defined) it reports.
- 4361bcd: What the first run over seven v13 projects taught the audit and the migrate command.
  
  - `audit` gains `VTTF-AUDIT-017` (the jQuery `renderChatMessage` hook, removed in v15) and `VTTF-AUDIT-018` (a class on an Application v1 base, removed in v16).
  - `VTTF-AUDIT-007` resolves the token attributes against `template.json` too, so a system that still declares its types there is not flagged for a bar that works.
  - Both commands skip minified bundles (`*.min.js`): a vendored library is not the author's to fix.
  - `migrate` rewrites `rollMode: <expression>` to `messageMode: Roll._mapLegacyRollMode(<expression>)` instead of asking, handles a template-literal deletion key such as `` [`flags.${id}.-=old`] ``, and notes every `renderChatMessage` handler.
- 89f9013: The bare v13 global aliases (`renderTemplate`, `ActorSheet`, `Actors`, `TextEditor`, `ChatLog` and about ninety more) warn on v14 and throw on v15. `vttforge audit` reports them as `VTTF-AUDIT-019`, and `vttforge migrate` renames each to its `foundry.*` path, which is the same object. A name the file declares or imports, an object key, a property, and a word inside a string are left alone.

### Patch Changes

- 66aaf98: `vttforge migrate` no longer renames the keys of a Dialog button, or of a class body that happens to hold a context-menu entry. An entry is an object whose own keys include `callback` and `name` or `condition`; a button has `icon`, `label` and `callback`, and keeps `callback` on v14.

## 0.10.1

### Patch Changes

- 60d3222: `vttforge audit` rules 011 to 016 and `vttforge migrate` no longer match inside comments. A call quoted in a JSDoc block or a `// TODO` line was a finding, and `migrate` rewrote it.

## 0.10.0

### Minor Changes

- 11afe13: `vttforge migrate` rewrites a v13 system or module for v14: bare `mergeObject`-style globals, `-=` and `==` update keys, `rollMode`, context-menu and header-control keys, numeric Active Effect modes, whole-array `CONFIG.statusEffects` assignment, `legacyTransferral`, the core-sheet unregister lines, and the manifest's `type` and `compatibility`. It reports by default and writes with `--write`; what it cannot decide it reports as needing a decision.

### Patch Changes

- c7a9920: The templates pin `@vttforge/core` at `^0.15.0`, the release that carries `@SystemSetting`.

## 0.9.0

### Minor Changes

- 2224420: Target Foundry v14.
  
  - `vttforge init` writes `"type"` into the manifest and sets `compatibility` to `{ "minimum": "14", "verified": "14" }`. The system templates no longer unregister the core sheets, because v14 registers none.
  - `vttforge audit` gains six rules for the v13 code v14 broke or deprecated: bare utility globals such as `mergeObject` (`VTTF-AUDIT-011`, HIGH), `-=` / `==` update keys (012), `rollMode` (013), whole-array `CONFIG.statusEffects` assignment (014), `legacyTransferral` (015) and numeric Active Effect modes (016). `VTTF-AUDIT-002` is now HIGH: v14 dropped the shim for the flat `gridDistance` / `gridUnits` keys.

## 0.8.1

### Patch Changes

- 0034209: Follow the `@vttforge/core` and `@vttforge/vite-plugin` minors in the scaffold's pins, so a new project gets the decorators and the build that lowers them.
  
  On a `0.x` version a caret pins the minor, so the old pins would have kept new projects on the releases before them. The templates ship inside this package, so the corrected pins only reach anyone when the CLI is published too.

## 0.8.0

### Minor Changes

- 89b7ffa: **Breaking.** Removes 23 internal exports from the package index.
  
  Every package here is below `1.0.0`, where a minor may break you. This one does.
  
  The product here is the `vttforge` binary. Its index had grown to re-export the pieces the commands are built from, and 33 of 60 exports were reachable only by importing them by name. The previous release tagged them `@internal`; this one removes them.
  
  Gone: `scaffold`, `substitute`, `templatesRoot`, `createLink`, `readLinkTarget`, `removeLink`, `setupDevSymlink`, `cleanupDevSymlink`, `resolveViteInvocation`, `runViteBuildOnce`, `spawnViteWatch`, `ViteNotInstalledError`, `detectPackageManager`, `detectProjectPackageManager`, `execInvocation`, `installCommand`, `autoDetectFoundryDataDir`, `configPath`, `foundryPackagesDir`, `looksLikeFoundryDataDir`, `resolveFoundryDataDir`, `loadConfig`, `saveConfig`, and the types that existed only for them (`ScaffoldOptions`, `ScaffoldVars`, `CreateLinkOptions`, `PackageManager`, `ResolveDataDirOptions`, `VTTForgeConfig`).
  
  What remains is what the package is for:
  
  - `runInit` and `ScaffoldError`, which is what `create-vttforge` calls.
  - The audit surface: `runAudit`, `runManifestRules`, `runSourceRules`, `formatReport`, `SEVERITY_RANK`, and the `RuleFn` / `RuleResult` / `Severity` / `AuditReport` types. Write your own rule and hand it to the same reporter the CLI uses.
  - `runDev`, `runBuild`, `emitReleaseZip`, `emitZip` and `readManifest`, still `@experimental`.
  
  Every removed export was checked: nothing outside this package imported any of them. If one of these was your only way to do something, open an issue and it comes back as a supported export rather than a leak.
  
  Use the `vttforge` command for everything else.

## 0.7.1

### Patch Changes

- 7920fa2: Say which exports are supported, which are experimental, and which are internal.
  
  This package's product is the `vttforge` binary, and its index had grown to re-export the pieces the commands are built from. 60 exports, of which 33 were reachable only by importing them directly. Nothing outside the package imports them.
  
  They are now tagged where they are defined, so the tag reaches the published types and your editor shows it:
  
  - **Supported**, under the deprecation policy: `runInit` and the audit surface (`runAudit`, `runManifestRules`, `runSourceRules`, `formatReport`, and the `RuleFn` / `RuleResult` / `Severity` types). `create-vttforge` calls `runInit`, and the audit rules are a deliberate extension point.
  - **`@experimental`**: plausibly useful to a tool author, but nobody has asked, so the shape is a guess. Can change in a minor.
  - **`@internal`**: implementation detail (`substitute`, `templatesRoot`, `configPath`, the symlink and Vite-spawning helpers, and the rest). They keep working until the next major, and importing one is not supported today.
  
  Nothing is removed and no signature changed. If you are importing something tagged `@internal` and it is the only way to do what you need, open an issue.
  
  The other four packages came out clean: every export in `core`, `testing`, `vite-plugin` and `types` is reachable through the documented API.

## 0.7.0

### Minor Changes

- 7169a30: Stop scaffolding `template.json`, and add an audit rule for the damage it does.
  
  Foundry reads `template.json` on load and, for every type it lists, replaces that type's entry in `documentTypes` with a fresh object. Into the new object it copies only `htmlFields`, `filePathFields` and `gmOnlyFields`, and it reads them from the document level of `template.json` rather than from the type. So a system that declares this:
  
  ```json
  "documentTypes": { "Actor": { "character": { "htmlFields": ["biography"] } } }
  ```
  
  loses it the moment `template.json` lists `character` under `Actor`. The scaffolds did both, so every system created from them shipped with its `htmlFields` quietly discarded, taking HTML sanitization, ProseMirror enrichment, asset path migration and search indexing with it. Nothing errors, and the field goes on saving and loading, so the loss shows up much later as a stripped value or a path that never migrated.
  
  The types are declared in `system.json` under `documentTypes` and the shape comes from the `TypeDataModel`, so nothing needed the second file. New scaffolds do not ship one.
  
  `vttforge audit` reports the collision as `VTTF-AUDIT-010` (HIGH), naming the keys that get dropped. Run it on an existing project:
  
  ```bash
  npx vttforge audit
  ```
  
  If you have a `template.json` and no type in it declares one of those three keys in `documentTypes`, nothing changes for you.

### Patch Changes

- 4f81bfd: Follow the `@vttforge/core` minor in the scaffold's pin, so a new project gets the `onI18nInit` and `onSetup` hooks.
  
  On a `0.x` version a caret pins the minor, so `^0.11.0` would have kept new projects on the release before them.
- e9c184d: Follow the `@vttforge/styles` minor in the scaffold's pin.
  
  On a `0.x` version a caret pins the minor, so `^0.3.0` would have kept new projects on the old styles. The templates ship inside this package, so the corrected pin only reaches anyone when the CLI is published too.

## 0.6.0

### Minor Changes

- 65e8c13: `vttforge audit` gains two rules, both for failures a real module shipped.
  
  `VTTF-AUDIT-008` (HIGH) flags a sheet template that opens its own `<form>`. `BaseActorSheet` and `BaseItemSheet` set `tag: 'form'`, so the application element already is one, and a nested form owns the fields inside it: the submit reads the outer element, finds nothing, and every edit is dropped when the window closes. No error, no warning. It only looks at templates those two bases name in their `PARTS`, so a `BaseApplication` that legitimately builds a form is left alone.
  
  `VTTF-AUDIT-009` (MEDIUM) flags a subtype declared in `documentTypes` with no `TYPES` label. Foundry prints the raw key instead, so the sheet is titled `TYPES.Item.my-module.note` and the Create dialog offers the same string in its type dropdown. A label written nested or flattened both count, because Foundry reads both.

### Patch Changes

- 65e8c13: The scaffolding sheet templates no longer open a `<form>` the sheet already is. `BaseActorSheet` and `BaseItemSheet` set `tag: 'form'`, so the application element is the form; the nested one owned every field inside it, and the submit read the outer element and found nothing. A scaffolded project's sheets accepted every edit and dropped it when the window closed, with no error. Found by the new `VTTF-AUDIT-008`, which reported it against all four templates the first time it ran.

## 0.5.6

### Patch Changes

- 8a7ade5: Declare the Foundry globals with `var` so a consumer's own declarations can coexist. A package that adds `@vttforge/testing` to a typechecked project already declares `foundry`, `game`, `CONFIG`, `Hooks` and `ui` for its own source, and two `declare global` blocks only merge when both use `var`. With `const` on either side `tsc` stopped with `TS2451: Cannot redeclare block-scoped variable`, which is what a real consumer hit the first time it tried to typecheck its tests. The scaffolding templates are corrected the same way.

## 0.5.5

### Patch Changes

- 9b8ca8c: Plain punctuation in error messages, prompts and doc comments: em dashes replaced with sentence breaks, colons or parentheses. The generated API reference reads these comments, so they are public text.

## 0.5.4

### Patch Changes

- 7eeeb20: Rewrite the npm package descriptions to say what each package does today. `types` claimed full schema inference it does not have, `vite-plugin` claimed Handlebars HMR that lives in the dev loop, and `cli` did not mention `audit`.

## 0.5.3

### Patch Changes

- 578ba31: Bring the package READMEs in line with what shipped. `core`, `styles`, `types` and `vite-plugin` still described themselves as v0.0.1 placeholders with "planned" features; `cli` did not mention `audit`.
- 8fef09a: Rewrite the four `init` templates against the current SDK.
  
  The scaffolds still showed the patterns the SDK exists to replace: `as any` on the sheet bases, sheets registered by hand with `Actors.registerSheet`, untyped data models, and module templates that never called `registerModule`. A project created today contradicted the docs from its first file.
  
  - `system-ts` / `system-js`: data models use the typed `BaseTypeDataModel(defineSchema)` factory; sheets are declared in `registerSystem({ sheets })` with stable ids; each sheet narrows `this.document` once in an `actor` / `item` getter; `tsconfig` turns on `noImplicitOverride`.
  - `module-ts` / `module-js`: built on `registerModule`. The scaffold adds a `note` Item sub-type (declared under `documentTypes`, keyed with `moduleSubType`), a sheet on `BaseItemSheet`, an `@Note[id]` enricher, a setting and a public API.
  - READMEs no longer say the packages are unpublished.
  - `vttforge audit` rules VTTF-AUDIT-004 and VTTF-AUDIT-007 now attribute a schema declared in a named factory (`class X extends BaseTypeDataModel(defineSchema)`) to the class that uses it. Before, a system on the typed factory was flagged for token attributes its schema did declare.
  - The template test now typechecks the TypeScript variants against the workspace `@vttforge/core`, so a template that drifts from the SDK fails in CI.
- ae724e3: Read the exported `VTTFORGE_*_VERSION` constants from `package.json` at build time. They were hardcoded and had fallen behind — `vttforge --version` printed `0.1.0` on the 0.5 line.

## 0.5.2

### Patch Changes

- e55a6dc: Templates pin `@vttforge/core@^0.11.0`.
  
  The base classes stopped carrying an index signature in that release, so a project scaffolded against an older core would not see the errors the new typing exists to raise.

## 0.5.1

### Patch Changes

- 57af020: Ship the template pins that were already corrected.
  
  The templates under `templates/*` name the `@vttforge/*` ranges a scaffolded project starts with. Those pins were kept current in the repo — a guard has caught a stale one eight times — but they were only ever corrected *in the repo*. The templates ride inside this package's tarball, and this package was never released alongside the bumps, so nothing reached anyone.
  
  `pnpm create vttforge` has been scaffolding `@vttforge/core@^0.6.0` while core shipped 0.10.0. A new project could not see sheet registration, text enrichers, or `BaseDocumentSheet`, and its lockfile would resolve a core four minors old.
  
  Templates now pin `@vttforge/core@^0.10.0` and `@vttforge/vite-plugin@^0.4.0`.
  
  The guard also learned the second half: if a release bumps a package the templates pin, it has to include `@vttforge/cli`, or the corrected pin sits in the repo and ships to nobody.

## 0.5.0

### Minor Changes

- 3eb8c96: `vttforge init` can now run without a terminal.
  
  Five values — id, title, description, author, license — were always asked for, with no flag to supply them. Clack prompts read from stdin, so with none attached the scaffolder hung: no error, no output, nothing to debug. That ruled out CI and scripts, and meant nothing could test the scaffolder through its own entry point.
  
  Each now has a flag, and `--yes` (`-y`) takes the default for anything not passed. A run with no terminal assumes `--yes`, so CI needs no extra flag.
  
  ```bash
  vttforge init pdf-character-sheet --type module --lang ts \
    --title "PDF Character Sheet" --license Apache-2.0 --yes
  ```
  
  The directory name is the one thing with no sensible default. Without a terminal to ask, the run stops and says so.

### Patch Changes

- 11187a0: Say what the scaffolded schemas mean.
  
  The generated number fields declared `required: true` but left `nullable` alone, so they still accepted `null` — and now that the types say so, that shows up as an error the author has to think about. They set `nullable: false`.
  
  The six ability scores share one spec instead of repeating it six times.
- 353633c: Build each ability score from a factory rather than one shared options object.
  
  A field keeps a reference to the options it was handed, and some field classes write back into that object. Six fields sharing one object is safe for the field this template uses, but it is not a habit to teach in code people copy and adapt.
- c24b2e9: Point the templates at the core version this release publishes.
  
  The `ColorField` and presence fixes take `@vttforge/core` to 0.6.0, and a
  caret pins the minor on a 0.x version, so the templates' `^0.5.0` would not
  have matched.

## 0.4.0

### Minor Changes

- 17a6b8c: Redraw only the sheets a template change actually affects.
  
  A sheet declares its templates in `static PARTS`, so the mapping is on the
  open window itself — no build-time graph needed. Each part names a primary
  `template` and may list further `templates`, which is where a partial it
  pulls in appears. Only the affected parts re-render, so scroll position and
  focus survive everywhere else. When nothing claims the file the whole screen
  still redraws, because a partial can be reached without any part naming it.
  
  The watcher now also skips a file whose content did not change. Vite rewrites
  its entire output on every build, so a filesystem event alone means "the
  bundler ran", not "the developer edited this" — and without this the language
  file gets resent untouched on every save, and the JSON path redraws every open
  window, undoing the scoping on the file that did change.
  
  Measured in a running world with 21 applications open: editing one sheet
  template went from 35 renders to 1.

## 0.3.0

### Minor Changes

- 5b72b4b: `vttforge dev` now applies saves in place, without a page refresh.
  
  It opens a small WebSocket, links `@vttforge/dev-module` into Foundry's
  modules directory, and watches the build output — sending a payload per
  changed CSS, template or language file.
  
  The socket is hand-written rather than pulled from a package. The CLI ships
  to every consumer, so each dependency is one they install too, and what is
  needed here is a narrow slice of the protocol: accept the upgrade, send
  unmasked text frames, notice when a client leaves.
  
  Watching `dist/` rather than hooking into Vite keeps this correct across
  bundler versions, and gives the served path directly — `dist/` is what
  Foundry mounts.
  
  Failing to start the bridge costs hot reload, not the dev loop. A busy port
  or a missing companion package prints why and carries on watching.
  
  New: `--hmr-port` to move the bridge off 31313.

### Patch Changes

- 1fb967d: Close the three soundness gaps `vttforge audit` shipped with, and a fourth
  found while fixing them.
  
  - `filePathFields` is an object whose keys are the field paths, not a flat
    array. Reading it as an array dropped every correctly declared path, so
    rule 004 reported declared fields as missing.
  - Modules register subtypes as `<moduleId>.<type>` while the manifest
    declares the bare key. The two were compared verbatim, so no module
    registration ever matched its own declaration.
  - Rule 007 searched every schema in the project for the token attribute.
    Token bars read `actor.system`, so an Item model declaring the same path
    satisfied the check on a system whose bars were in fact broken. The
    narrowing applies only when Actor registrations are known; with none
    found the rule falls back to the previous behaviour.
  - Registrations through bracket notation were invisible to the scanner
    entirely — which is the only form modules can use, since a dot in the key
    rules out property access.
- c90357e: Point the templates at the CLI version this release publishes.
  
  The templates asked for `@vttforge/cli@^0.2.0` while the release takes it to
  0.3.0. A caret pins the minor on a 0.x version, so that range would not have
  matched — every project scaffolded after the release would ask for a version
  the release had just superseded.

## 0.2.0

### Minor Changes

- 9462144: Require Node 26.

  The floor moves from `>=22.14.0` to `>=26.0.0` across every package and the
  four scaffolding templates, and the bundler target for the Node-side
  packages moves from `node22` to `node26`.

  Node 22 entered maintenance in October 2025 and receives security fixes
  only. Node 26 becomes the active LTS line on 2026-10-28.

  This is breaking for anyone on Node 22 or 24. It is marked `minor` rather
  than `major` on purpose: these packages are still on 0.x, where a minor
  signals the break, and a major would push every package to 1.0.0 — a claim
  of API stability that has not been audited, on packages two of which are
  still stubs.

  The templates move to the versions this release publishes. On 0.x a caret
  pins the minor, so their old ranges would not have matched.

  CI now pins Node through `actions/setup-node` instead of inheriting whatever
  the runner image ships, so the version the packages declare is the version
  they are tested on. It was not before: the workflow took the image's Node,
  and nothing enforced the declared floor because `engine-strict` is not set.

## 0.1.1

### Patch Changes

- 5f03da9: Move to citty 0.2 and cover argument parsing with tests.

  citty 0.2 is ESM-only, drops its runtime dependencies, and rewrites the
  parser on top of `node:util.parseArgs`. Parsing behaviour is unchanged for
  every flag this CLI defines — negation, aliases, positionals, `--flag=value`
  and boolean defaults all produce identical results on 0.1.6 and 0.2.2.

  The command tree moves from `bin.ts` to `cli.ts`, leaving the bin as the
  launch only. The definitions were unreachable from tests before, because a
  module that calls `runMain` on import runs the CLI. They are now covered,
  including `--no-install` and `--no-git`, which would have made the
  scaffolder install dependencies for someone who asked it not to had the
  parser rewrite changed them.

## 0.1.0

### Minor Changes

- 139802c: feat(cli): ship `vttforge audit` — scan for seven v13 footguns

  Closes the third and final slice of Track 1. `vttforge audit [path]` scans
  a system or module project root and reports findings against the
  `VTTF-AUDIT-NNN` catalog of v13 manifest + code footguns.

  **Rules implemented:**

  | ID               | Severity | Scope             | What it catches                                                                                                                                                                                                                                                                                                                                         |
  | ---------------- | -------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | `VTTF-AUDIT-001` | HIGH     | manifest          | `flags.hotReload` as array (v12) or missing required `extensions` key. Silently disables HMR.                                                                                                                                                                                                                                                           |
  | `VTTF-AUDIT-002` | MEDIUM   | manifest          | Top-level `gridDistance` / `gridUnits` (v12) instead of `grid: {type, distance, units, diagonals}` (v13). Auto-migrates today, removed in v14.                                                                                                                                                                                                          |
  | `VTTF-AUDIT-003` | LOW      | manifest          | `styles: ["foo.css"]` (string array) instead of `[{src, layer?}]` (v13). Auto-migrates but loses cascade-layer control.                                                                                                                                                                                                                                 |
  | `VTTF-AUDIT-004` | MEDIUM   | manifest + source | `HTMLField` / `FilePathField` declared in TypeDataModel schema but missing from `documentTypes.<Doc>.<subtype>.htmlFields` / `.filePathFields`. Server only sanitises declared paths → XSS risk on undeclared. Subtype-aware via `CONFIG.*.dataModels` + `registerSystem({ actorDataModels })` parsing; full-path matching through SchemaField nesting. |
  | `VTTF-AUDIT-005` | MEDIUM   | source            | `class X extends TypeDataModel` without a `prepareBaseData()` method. Active Effects apply between base and derived; consumers see uninitialised fields. Checked per class.                                                                                                                                                                             |
  | `VTTF-AUDIT-006` | LOW      | source            | `_addDataFieldMigrations()` override on a TypeDataModel subclass. Real API is `static migrateData(source)` calling singular `super._addDataFieldMigration(...)`.                                                                                                                                                                                        |
  | `VTTF-AUDIT-007` | MEDIUM   | manifest + source | `primaryTokenAttribute` / `secondaryTokenAttribute` doesn't resolve to a `SchemaField({ value, max })` at the exact dot-path. Nested paths like `attributes.hp` are traversed.                                                                                                                                                                          |

  **CLI surface:**

  ```bash
  vttforge audit                  # scan cwd, print markdown
  vttforge audit ./my-project     # scan a different path
  vttforge audit --json           # machine-readable JSON for CI piping
  vttforge audit --strict         # exit 1 on any finding (default: HIGH only)
  ```

  **Exit codes:**
  - `0` — clean, or only MEDIUM/LOW findings (advisory mode)
  - `1` — at least one HIGH finding, or any finding in `--strict`

  Uses `process.exitCode` (not `process.exit`) so piped JSON reports aren't
  truncated on failing CI runs.

  **Implementation notes:**
  - Pure read-only — never modifies the source tree.
  - Regex-based source scanning. The trade-off is occasional false negatives
    on heavily-formatted code; an AST dependency (TypeScript compiler) would
    add ~30MB to the CLI for seven pattern checks. Rule 007's
    `SchemaField({value, max})` detection uses a balanced-brace scan plus a
    depth-tracking top-level-key extractor to correctly distinguish
    SchemaField siblings from nested constructor options.
  - Rule 005 distinguishes `extends TypeDataModel` (direct, flagged) from
    `extends BaseTypeDataModel()` (VTTForge factory, safe) via the `\b`
    word boundary, and is checked per class so a sibling subclass without
    the hook doesn't hide behind a sibling that has it.
  - Rule 004 takes the FULL schema path through enclosing SchemaField
    wrappers and matches exactly against declared paths (with `system.`
    prefix stripped — Foundry convention).

  **Tests:** 247 passing (+13 new test files, ~110 new test cases). Integration
  suite scaffolds each of the four templates and runs the audit against the
  output — they must report zero findings, otherwise either a template
  regressed or the audit grew a false positive.

- 09de435: feat(cli): ship `vttforge dev` and `vttforge build`

  `@vttforge/cli` graduates from "scaffold-only" to a full local dev loop.

  **`vttforge dev`** — single-process dev experience for system/module work:
  1. Runs `vite build` once to populate `dist/` and emit the manifest.
  2. Reads the manifest, detects whether the project is a system or module.
  3. Resolves the Foundry user-data directory via a four-step chain:
     `--data-dir` flag → `FOUNDRY_DATA_DIR` env → project's
     `.vttforge/config.json` → OS default with interactive first-run
     prompt that saves the choice. OS detection honors `XDG_DATA_HOME`
     on Linux and `%LOCALAPPDATA%` on Windows.
  4. Drops a symlink at `<dataRoot>/Data/<systems|modules>/<id>` pointing
     at the project's `dist/`. Cross-platform — `junction` on Windows so
     the call succeeds without Developer Mode or admin elevation; safety
     rails refuse to overwrite real files/directories.
  5. Spawns `vite build --watch` with inherited stdio, blocks until
     SIGINT/SIGTERM, then cleans up the symlink and kills vite.

  When Foundry runs with `--hotReload`, file saves trigger live reload
  without a browser refresh — chokidar follows the symlink and Foundry's
  built-in dispatcher swaps CSS/HBS/JSON in place. No additional client
  wiring needed in this release.

  **`vttforge build`** — produces a foundryvtt.com-ready release zip:
  1. Cleans `dist/`, runs `vite build` in production mode.
  2. Reads the manifest for `id` + `version`.
  3. Emits `<id>-<version>.zip` at the project root with contents at the
     zip root (no wrapper folder), pulling in `LICENSE`, `README.md`, and
     `CHANGELOG.md` from the project root when present and not already
     inside `dist/`.

  **Templates updated** — all four (system-ts, system-js, module-ts,
  module-js) now ship `pnpm dev` / `pnpm build` aliased to the new
  commands, drop the manual `ln -s` instructions, and gain
  `@vttforge/cli` as a devDependency. The release workflow continues to
  invoke vite directly so URL injection happens after build but before
  zipping; it now validates tag-derived version strings and passes every
  GitHub-supplied value via `env:` instead of inline interpolation to
  close a command-injection vector that a malicious tag push could
  otherwise exploit.

  **Internals exposed** — `runDev`, `runBuild`, `emitReleaseZip`,
  `setupDevSymlink`, `resolveFoundryDataDir`, `createLink`/`removeLink`,
  `readManifest`, and `emitZip` are all importable from `@vttforge/cli`
  for consumers building higher-level tooling.

  **Dependencies** — adds `archiver` (zip emission) pinned to `^7` since
  archiver v8 went ESM-only with renamed exports that DefinitelyTyped
  hasn't caught up to yet.

- eb1c41d: feat(cli): ship the `vttforge init` scaffolder + four built-in templates

  `@vttforge/cli` now provides a real, interactive scaffolder. `vttforge init`
  (or `pnpm create vttforge` via the new `create-vttforge` package) walks the
  user through naming the project, picking system/module + TypeScript/JavaScript,
  and writing a complete VTTForge starter into a new directory.

  **Bin commands:**
  - `vttforge init [name]` — interactive scaffolder. Honors `--type`, `--lang`,
    `--no-install`, `--no-git` flags; everything else is prompted for via
    `@clack/prompts`. Detects the calling package manager via
    `npm_config_user_agent` (pnpm / npm / bun / yarn) and offers to run
    `<pm> install` after writing files. Optionally initializes a git repo
    with an initial commit.
  - `vttforge dev`, `vttforge build`, `vttforge audit` — reserved subcommands
    that print a discoverable next-step message until their real
    implementations land in a later release.

  **Four built-in templates** under `packages/cli/templates/`:
  - `system-ts` / `system-js` — realistic Foundry v13+ system that mirrors
    the reference `examples/simple-system`. Ships `CharacterData` + `GearData`
    TypeDataModels, `CharacterSheet` + `GearSheet` extending `BaseActorSheet`
    / `BaseItemSheet`, a `createMigrationRunner` with one example migration,
    Handlebars templates for both sheets, the four v13 manifest shapes
    (`grid`, `styles: [{src}]`, `flags.hotReload` at the root of `flags`,
    per-subtype `htmlFields`), and a tagged-release GitHub Actions workflow
    that builds + zips + publishes to a GitHub Release.
  - `module-ts` / `module-js` — minimal but realistic module. Registers a
    client-scope setting via `SystemConfig` from `@vttforge/core`, listens on
    `renderActorSheetV2` to tag the rendered sheet with a discreet badge,
    exposes a tiny API on `game.modules.get(id).api`, and ships the same
    tag-driven release workflow.

  **New package — `create-vttforge`** — thin wrapper around `@vttforge/cli init`
  that enables the `pnpm create vttforge my-system` / `npm create vttforge@latest my-system`
  UX familiar from the `create-vite` / `create-next-app` ecosystem.

  44 unit tests cover the substitution logic, the package-manager detector, and
  a per-template integration suite that scaffolds every variant into a temporary
  directory and asserts shape (no leftover placeholders, valid manifest,
  expected files). Templates are excluded from biome and vitest scanning since
  they contain `{{PLACEHOLDER}}` strings that aren't valid TypeScript/JSON until
  substitution.

- 4d34985: Move to Vite 8.

  The plugin's `vite` peer range now reads `^8.2.2`, so a project still on
  Vite 6 or 7 will not satisfy it. The four `vttforge init` templates move
  with it, which keeps a freshly scaffolded project free of a peer conflict.

  The plugin itself needed no code change — it uses only the `config` hook
  and the `Plugin` and `UserConfig` types, all unchanged across the two
  majors.

### Patch Changes

- 6e36de2: Move the release-zip writer to archiver 8.

  Archiver 8 is ESM-only and dropped its default export, so the old
  `archiver('zip', options)` factory call is gone. The writer now builds the
  named `ZipArchive` class directly. Same options, same output: package
  contents sit at the zip root with no wrapper folder, and LICENSE, README
  and CHANGELOG still ride along from the project root when present.

- edd88fe: Move the prompts to `@clack/prompts` 1.x, and fix a validator that let a
  missing package id through.

  Clack 1.x hands validators `string | undefined` instead of `string`, since
  it calls them before anything is typed. Widening the signatures surfaced a
  latent bug in the package-id check: it called `RegExp.test` on the raw
  value, and an undefined value coerces to the string `"undefined"`, which
  matches the allowed pattern. A missing id therefore passed validation. The
  check now coalesces first.

  The three validators are exported and covered by tests. They were only
  reachable through the interactive prompt before, so nothing exercised them.

- 4ba725c: Point the scaffolding templates at the versions this release publishes.

  The templates asked for `@vttforge/core@^0.3.0` and
  `@vttforge/vite-plugin@^0.1.0`. On a 0.x version a caret pins the minor, so
  `^0.3.0` means `>=0.3.0 <0.4.0` — and this release takes core to 0.4.0 and
  the plugin to 0.2.0. Left alone, every project scaffolded after the release
  would ask for versions the release had just superseded.

## 0.0.1

Initial placeholder release — package name reserved on npm. Implementation lands in v0.3.0.
