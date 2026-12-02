# CLI reference

```bash
bun create vttforge my-system        # or: bunx @vttforge/cli init my-system
```

## `vttforge init`

```bash
vttforge init <name> [--type system|module] [--lang ts|js]
                     [--id <id>] [--title <t>] [--description <d>]
                     [--author <a>] [--license <spdx>]
                     [--yes] [--no-install] [--no-git]
```

Writes a runnable project into `<name>/` from one of four templates. It asks
for anything not passed; `--yes` takes the defaults instead, so the command
works in CI. It installs with the package manager that invoked it: `bun`, `npm`, `pnpm`
or `yarn`.

| Template | What you get |
|---|---|
| `system-ts` / `system-js` | One Actor type and one Item type on typed data models, a tabbed character sheet with drag-drop, a migration runner, a setting |
| `module-ts` / `module-js` | A `note` Item sub-type on `registerModule`, its sheet, an `@Note[id]` enricher, a setting, a public API |

The TypeScript templates typecheck against the published `@vttforge/core`
with nothing to configure.

## `vttforge dev`

```bash
vttforge dev [--foundry-data <path>] [--port <n>]
```

Builds once, links `dist/` into Foundry's data directory, installs the
`@vttforge/dev-module` companion, and watches. See [the dev
loop](/guide/dev-loop) for what reloads in place.

The first run asks where Foundry keeps its data and saves the answer to
`.vttforge/config.json`. `--foundry-data` (alias `--data-dir`) or the
`FOUNDRY_DATA_DIR` variable overrides it. `--port` moves the hot-reload
bridge off `31313`.

## `vttforge build`

Runs the production build and writes `<id>-<version>.zip` at the project
root, manifest at the top level, which is what foundryvtt.com expects.
`LICENSE`, `README.md` and `CHANGELOG.md` go in when present.

The scaffold's release workflow runs this on every tag and attaches the zip
and the manifest to a GitHub Release.

## `vttforge lint`

```bash
vttforge lint [dir] [--fix] [--no-audit] [--strict]
```

Biome over the project, then `vttforge audit`. Biome ships as a dependency
of the CLI, so a scaffolded project lints and formats without installing or
configuring anything: the templates' `lint` and `format` scripts call this.

Biome runs with `lint/vttforge-biome.json` from the CLI package: the
recommended rules, the house formatting, and the Foundry globals
(`game`, `canvas`, `CONFIG`, `Hooks`) declared. A
`biome.json` or `biome.jsonc` at the project root replaces it outright, so a
project that wants to change a rule copies the shipped file to `biome.json`
and edits it.

`--fix` writes the safe fixes and formats the files; without it the run only
reports. `--no-audit` skips the audit; `--strict` passes through to it. The
exit code is non-zero when either half fails.

## `vttforge audit`

```bash
vttforge audit [dir] [--json] [--strict]
```

Checks the manifest and the source against the v14 breakages that fail
quietly: nothing in the console, a feature that does not work, or a
deprecation warning that turns into a removal two versions from now.

| Code | Severity | What it catches |
|---|---|---|
| `VTTF-AUDIT-001` | HIGH | `flags.hotReload` in the wrong shape, so hot reload is silently off |
| `VTTF-AUDIT-002` | HIGH | Top-level `gridDistance` / `gridUnits`; v14 dropped the shim, so the system falls back to the default grid with no warning |
| `VTTF-AUDIT-003` | LOW | `styles` as an array of strings, the v12 shape |
| `VTTF-AUDIT-004` | MEDIUM, HIGH | An `HTMLField` or `FilePathField` not listed in `documentTypes`, nor at the document level of a `template.json` that still lists the type; the server only sanitises declared paths. HIGH when `htmlFields` or `filePathFields` lists the path with a `system.` prefix: the server adds that prefix itself, so the entry matches nothing and the value is stored unchecked. Write paths relative to `system` |
| `VTTF-AUDIT-005` | MEDIUM | A `TypeDataModel` without `prepareBaseData`; Active Effects apply in an `initial` phase between it and `prepareDerivedData`, and in a `final` phase after |
| `VTTF-AUDIT-006` | LOW | An `_addDataFieldMigrations` override; the signature is not what it looks like |
| `VTTF-AUDIT-007` | MEDIUM | `primaryTokenAttribute` / `secondaryTokenAttribute` not pointing at a `{ value, max }` field, in a data model (a `SchemaField` with both keys, or `resourceField()`) or in `template.json`; the token bar degrades with no error |
| `VTTF-AUDIT-008` | HIGH | A sheet template that opens its own `<form>` when the sheet base already is one; the fields belong to the inner form, so closing the sheet drops every edit |
| `VTTF-AUDIT-009` | MEDIUM | A subtype declared in `documentTypes` with no `TYPES` label; Foundry prints the raw key as the type's name |
| `VTTF-AUDIT-010` | HIGH | A `template.json` listing a type whose `documentTypes` entry declares `htmlFields`, `filePathFields` or `gmOnlyFields`; Foundry replaces the entry and drops them |
| `VTTF-AUDIT-011` | HIGH | A bare `mergeObject`, `getProperty`, `deepClone` and friends, `Math.clamped`, or `game.template`; v14 removed the shims, so the call throws the first time it runs |
| `VTTF-AUDIT-012` | MEDIUM | A `-=key` or `==key` update key; replaced by `_del` and `_replace`, removed in v16 |
| `VTTF-AUDIT-013` | MEDIUM | `rollMode`, `CONFIG.Dice.rollModes` or `DICE_ROLL_MODES`; replaced by `messageMode` and `CONFIG.ChatMessage.modes`, removed in v16 |
| `VTTF-AUDIT-014` | MEDIUM | `CONFIG.statusEffects = [...]`; the assignment replaces the whole palette and drops the core conditions and what other packages added |
| `VTTF-AUDIT-015` | MEDIUM | `legacyTransferral`; v14 removed the flag and applies Item effects in place |
| `VTTF-AUDIT-016` | MEDIUM | `CONST.ACTIVE_EFFECT_MODES`; changes now live in `system.changes` with a string `type`, removed in v16 |
| `VTTF-AUDIT-017` | MEDIUM | The jQuery `renderChatMessage` hook; removed in v15, `renderChatMessageHTML` hands the element |
| `VTTF-AUDIT-018` | LOW | A class extending an Application v1 base (`Application`, `FormApplication`, `Dialog`, `ActorSheet`, `ItemSheet`); removed in v16 |
| `VTTF-AUDIT-019` | MEDIUM | A bare v13 global alias (`renderTemplate`, `ActorSheet`, `Actors`, `TextEditor`, `ChatLog`, ...); it warns on v14 and throws on v15, and the namespaced path is the same object |
| `VTTF-AUDIT-020` | HIGH | A release workflow that zips the checkout of a project that builds to `dist/`, or builds and then zips the source tree; the published package has no entry file and no world starts on it |
| `VTTF-AUDIT-021` | HIGH | A template that calls <code v-pre>{{#select}}</code> or <code v-pre>{{colorPicker}}</code>; v14 removed both, so the template throws "Missing helper" and whatever renders it never opens |
| `VTTF-AUDIT-022` | HIGH | Source that talks on the package socket channel while the manifest has no `"socket": true`; Foundry never opens the channel, the emit returns without an error, and no listener anywhere fires |
| `VTTF-AUDIT-023` | LOW | A call on the legacy `Dialog` class: `new Dialog(`, `Dialog.confirm(`, `Dialog.prompt(` or `Dialog.wait(`; removed in v16, use `DialogV2`. A file that defines or imports its own `Dialog` is skipped |

Rule 022 wants the package channel, not the socket. Core events ride the same
socket under their own names and work without the flag, so a bare
`game.socket.on('userActivity', ...)` is not a finding. A file naming
`module.<id>` or `system.<id>`, or calling `registerSocket`, is.

Rule 020 only fires for a project on the vite plugin (or a `build` script that
runs vite), and only for a workflow that publishes a zip or a manifest. Rules
011 to 019 blank out comments before they match, so a call quoted in a
JSDoc block is not a finding. Rules 004 and 007 read the schema whether it is a `static defineSchema()` or
a function handed to `BaseTypeDataModel`, and scope it to the class
registered for that document. Rule 008 only looks at templates a
`BaseActorSheet` or `BaseItemSheet` names in its `PARTS`, since those are the
bases that set `tag: 'form'`. Rule 009 accepts a label written either nested
or flattened, because Foundry reads both.

The exit code is non-zero on a HIGH finding. `--strict` makes any finding
fail, for CI. `--json` prints the report as data.

## `vttforge migrate`

```bash
vttforge migrate [dir] [--write] [--strict] [--json]
```

Rewrites a v13 project for v14. Without `--write` it only reports what it
would change, one line per edit, so you catch a rewrite that landed in a
string or a comment before it reaches the file. Run it, read the report, run
it again with `--write`, then run `vttforge audit`.

A rewrite it cannot make safely is never attempted: it becomes a "needs a
decision" line and the run goes on. With `--write`, every file is rewritten
in memory before the first one is written, so a run that throws on one file
leaves the tree as it was. `--strict` exits 1 when any decision is left,
which is what a CI step wants: the build fails instead of shipping code
that still needs a hand.

| Rewrite | Before | After |
|---|---|---|
| Removed globals | `mergeObject(a, b)`, `Math.clamped(x, 0, 1)` | `foundry.utils.mergeObject(a, b)`, `Math.clamp(x, 0, 1)` |
| v13 aliases | `renderTemplate(p, d)`, `extends ActorSheet`, `Actors.registerSheet(...)` | `foundry.applications.handlebars.renderTemplate(p, d)`, `extends foundry.appv1.sheets.ActorSheet`, `foundry.documents.collections.Actors.registerSheet(...)` |
| Data operators | `'-=system.bio': null`, `` [`flags.${id}.-=old`]: null ``, `"==system.stats": {...}` | `'system.bio': _del`, `` [`flags.${id}.old`]: _del ``, `"system.stats": _replace({...})` |
| | `performDeletions: true`, `foundry.utils.objectsEqual` | `applyOperators: true`, `foundry.utils.equals` |
| Roll modes | `rollMode: 'gmroll'`, `game.settings.get('core', 'rollMode')` | `messageMode: 'gm'`, `game.settings.get('core', 'messageMode')`. A `rollMode` inside `messageOptions` stays, with a note: `rollInitiative` reads the new key one level up |
| | `rollMode: chosen` | `messageMode: Roll._mapLegacyRollMode(chosen)` |
| | `CONFIG.Dice.rollModes`, `CONST.DICE_ROLL_MODES.PRIVATE` | `CONFIG.ChatMessage.modes`, `"gm"` |
| Context menus and header controls | `name`, `condition`, `callback` | `label`, `visible`, `onClick` |
| Active Effects | `mode: CONST.ACTIVE_EFFECT_MODES.ADD` | `type: "add"` |
| Status effects | `CONFIG.statusEffects = list;` | `for (const effect of list) CONFIG.statusEffects[effect.id] = effect;` |
| Gone in v14 | `CONFIG.ActiveEffect.legacyTransferral = ...`, `activeEffect: { legacyTransferral }`, `Actors.unregisterSheet('core', ...)` | removed |
| Manifest | no `type`, `compatibility` below 14 | `"type": "system"` or `"module"`, `minimum` and `verified` at `"14"` |

What it will not decide, it reports as "needs a decision": a `game.template`
read (which becomes `game.model` or a `documentTypes` lookup depending on what
was read), the parameter list of a renamed `callback` (`onClick` receives
`(event, target)`), a `renderChatMessage` handler (the hook is removed in v15
and its replacement hands an element, not a jQuery object), a root-level
`changes` array on an effect (now `system.changes`), a `compatibility.maximum`
below 14, and the flat `gridDistance` / `gridUnits` keys. Minified bundles
(`*.min.js`) are vendored libraries; migrate skips them, and so does the audit.

The rewrites are text-based, like the audit rules they mirror. They leave
comments alone, and they rewrite a match inside a string literal too, which
the preview reports.

### `--data-models`

```bash
vttforge migrate --data-models [--style plain|sdk] [--lang js|ts] [--write]
```

`template.json` is deprecated since v14 and removed in v16. Its replacement
is a data model per type, registered on `CONFIG.<Document>.dataModels`, with
the type names declared under `documentTypes` in the manifest. The template
already says what each field is, so this reads it and writes the classes:
one `scripts/data/<document>/<type>-data.mjs` per type, and a
`templates.mjs` beside them with one function per shared template, which the
types that listed it spread. A number becomes a `NumberField` (`integer`
when the default is one), a boolean a `BooleanField`, a string a
`StringField` (an `HTMLField` when the key reads like rich text), an object a
`SchemaField`, an array an `ArrayField`. What it had to guess, it says: an
empty array, a `null`, a template a type lists that the file does not
define.

`--style plain` writes classes on `foundry.abstract.TypeDataModel` and
needs nothing installed; `--style sdk` writes them on `BaseTypeDataModel`
from `@vttforge/core`, which types `this` inside `prepareDerivedData`. The
report ends with the `documentTypes` block to paste into the manifest and
the registration to add at `init`. It never overwrites an existing file.
Delete `template.json` once every type has a model: while it exists, Foundry
resets each listed type's `documentTypes` entry on every start.

### `--sheets`

```bash
vttforge migrate --sheets [--lang js|ts] [--write]
```

Application v1 classes still run on v14 and are removed in v16. `--sheets`
writes, next to each such class, a file with the same name and `.v2` before
the extension: an `ActorSheet` / `ItemSheet` lands on `BaseActorSheet` /
`BaseItemSheet` from `@vttforge/core`; a `FormApplication` / `Application`
lands on `HandlebarsApplicationMixin(ApplicationV2)` with no SDK import. It
leaves the original alone; the report says where to point `registerSheet`, or
whatever constructs the app, once you have read the result.

What it carries over mechanically: `defaultOptions` (classes, size,
`resizable`, `submitOnChange`) as `DEFAULT_OPTIONS`; `tabs` as `TABS` with
the ids read from the template; `dragDrop` as `DRAG_DROP`; `template` as
`PARTS`; `getData` as `_prepareContext` with `actor`/`item`, `system` and
`items` set on the context; every `html.find(sel).click(handler)` as an
`actions` entry named after the selector, with the handler's signature
changed to `(event, target)`; other events (`dblclick`, `change`, ...) as
listeners in `_onRender`; on an actor sheet, `_onDropItem` / `_onDropActor`
as `onDropItem` / `onDropActor`, with the old payload argument read as
`item.toDragData()` and the old `super._onDropItem` call as the
`createEmbeddedDocuments` it used to make; `enrichHTML(x, { async: true })`
as `enrichHTML(x)`; `event.currentTarget`, `$(...)`, `.data(...)`, `.parents(...)` and `html.find`
as their DOM equivalents (`html.find` becomes `this.element.querySelectorAll`, so
`.length` and `[0]` keep working); `Dialog.confirm` as `DialogV2.confirm`;
`new Dialog({...}).render(true)` as `DialogV2.wait({...})` with the `buttons`
object as a list (`default` marks the button, the `<i>` icon becomes its
class) and each `(html) => ...` callback on the `(event, button, dialog)`
signature with `html[0]` and `html.find` read from `dialog.element`;
`Dialog.prompt` as `DialogV2.prompt`, with the `yes`, `no` and `close`
callbacks moved the same way and `rejectClose` kept when it was written. On a
`FormApplication`, `id`, `title`
and `closeOnSubmit` move into `DEFAULT_OPTIONS` (`tag: 'form'`, `window`,
`form.handler`) and `_updateObject(event, data)` becomes the static
`formHandler(event, form, formData)` with `data` read from
`formData.object`.

What it leaves as a `// TODO(migrate)` line, and lists in the report with its
line number: a `new Dialog` whose options are not a plain literal or that
has no `buttons`, a second `tabs` entry (only the first nav is wired), a
`_onDropItem` on an item sheet (the base never calls it there), a
`_updateObject` on a document sheet, jQuery calls with no plain DOM
equivalent, `this.object` on a FormApplication, a `get template()` that picks the template at runtime, tab
ids that were not found in the template, and the v1 lifecycle overrides
(`setPosition`, `_getHeaderButtons`, `_render`, ...) that ApplicationV2
replaces with its own hooks.

The generated file is a draft to read: run `vttforge lint --fix` on it, work
through the `TODO(migrate)` lines, then run `vttforge audit` again, since the
v14 rules apply to the new file too. On a real v1 system the hand edits were
the per-type template choice, the root `<form>` in each sheet template, and
one `setPosition` override; everything else ran as generated.

Each template the class names gets `data-action="<name>"` on the elements
that matched each selector, `data-action="vttforgeTab"` and `data-group` on
the tab links, and `data-group` on the panes. It reports a root `<form>` and
leaves it in place: the old class still renders that template. Once the old
class is gone, make that root a `<div>`, not nothing: a part has to render
one element.
