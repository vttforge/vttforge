# @vttforge/testing

## 0.15.0

### Minor Changes

- ff460b9: A test that passed against the mock can now fail, because the mock refuses what Foundry refuses. `create` and `createDocuments` on `createMockConfig()` classes no longer read `id`, and read `_id` only with `{ keepId: true }`: `create({ id: 'x' })` now gets a new id. A repeated id rejects, and a repeat inside one `createDocuments` call rejects the whole call. `game.settings.set` throws for a key that was never registered and rejects a `world` setting for a non-GM user. `onChange` runs on the first write and then only when the value changed. `Hooks.call` stops at the first listener that returns `false`. `Hooks.call` and `Hooks.callAll` log a listener's error and go on, and `callHook` still throws. `Hooks.once` runs once and `Hooks.off` removes a listener. The default user is still a GM.
  
  Other changes that can break a test: `game.user` gains `role` and `active`. `RecordedHook` gains a required `id`, and `Hooks.on` returns that id. `ActiveEffect.phases` is an object, not an array. `game.users` always holds the current user, and a `users` entry with its id is merged into `game.user`.
  
  The mock also gains what code under test reads. `foundry.data.operators` and the globals `_del` and `_replace` exist, and a mock document's `update` applies them. `foundry.utils.mergeObject` merges deeply and takes `inplace`, `insertKeys`, `insertValues`, `overwrite`, `recursive`, `enforceTypes` and `applyOperators`. `withMockFoundry` takes a `users` list for `game.users`, with `role` and `activeGM`, and sets `CONFIG.queries`. `MockUserOptions` is exported. `createMockConfig()` fills `ChatMessage.modes` and makes `TextEditor.inserts` an array.

### Patch Changes

- e45e328: Code that compiled can stop compiling, because these types now follow Foundry v14:
  
  - `ChatMessageLike.timestamp` is `number | null`. The server stamps it after creation.
  - `CONFIG.ActiveEffect.phases` is an object keyed by phase id, not a list.
  - `CONFIG.TextEditor.inserts` is a list, not an object.
  - `DialogV2.confirm` resolves to `boolean | null`. It is `null` when the reader closes the dialog.
  - `action` on a header control is optional, because a control may carry only `onClick`.
  - `detachWindow()` and `attachWindow()` return a promise, so an override typed `void` fails.
  - The `get<Document>PlaceableContextOptions` hooks exist for placeable documents only.
  
  Also new: `render({ window: { detached: true } })` compiles, `game.users.activeGM` exists, and `createOrReplaceDocuments` is an optional static on document classes.
- Updated dependencies [e45e328]
  - @vttforge/types@0.12.0

## 0.14.3

### Patch Changes

- 49bc639: `startFoundryContainer()` starts current Foundry v14 builds again. Foundry now refuses the licence form when the request does not name its own origin, so the start timed out after five minutes. The harness sends the origin. If Foundry refuses the form for another reason, the start fails at once and prints what Foundry answered.

## 0.14.2

### Patch Changes

- Updated dependencies [39ca019]
  - @vttforge/types@0.11.1

## 0.14.1

### Patch Changes

- 3dc6f13: `modules`, `actors`, `items` and `journal` take fixtures declared as an
  interface, not only object literals.
  
  `MockModuleOptions` and `MockWorldDocument` carried an index signature, and an
  interface never satisfies one. So a test that declared its fixtures the ordinary
  way:
  
  ```ts
  interface Handle { id: string; title: string; version: string }
  withMockFoundry({ modules: handles });
  ```
  
  failed to compile with "Index signature for type 'string' is missing in type
  'Handle'", which reads like a puzzle when the object plainly has the fields the
  option wants. Both types are unions now, so the strict shape, an interface and a
  loose record all fit. Nothing that compiled before stops compiling.

## 0.14.0

### Minor Changes

- 1ebe47e: `game.actors`, `game.items` and `game.journal` are collections now, not empty
  arrays. A test that called `push` on one has to pass the documents up front
  instead, through the new options.
  
  An array answers `filter` and iteration. Code that reads a world calls `get`,
  `getName`, `find` and `size` as well, so a test had to hand it a collection
  built by hand, which is the thing this mock exists to remove. They answer all
  of it now, and `game.journal` exists at all for the first time.
  
  ```ts
  withMockFoundry({
    items: [createMockItem({ id: 'sword', name: 'Sword', type: 'weapon' })],
    actors: [createMockActor({ id: 'hero' })],
    journal: [{ name: 'PDFs' }],
  });
  
  game.items.get('sword');
  game.items.getName('Sword');
  [...game.items].filter((item) => item.type === 'weapon');
  ```
  
  Unlike `game.modules`, nothing is invented: a world holds the documents it
  holds, and `get` on an id that is not there answers `undefined`, the same as
  Foundry. A document that names no id gets one, so `get` and `has` work either
  way.

## 0.13.2

### Patch Changes

- Updated dependencies [9b091fc]
  - @vttforge/types@0.11.0

## 0.13.1

### Patch Changes

- Updated dependencies [7f2a3e2]
  - @vttforge/types@0.10.0

## 0.13.0

### Minor Changes

- e781741: `game.modules` in the mock answers the rest of a collection: `values`, `keys`,
  `entries`, `filter`, `find`, `map`, `forEach`, `some`, `every`, `contents` and
  iteration. It answered `get`, `has` and `size`, which is enough for a package
  reading its own handle and nothing for one that walks the list. An update
  checker or a report is exactly the second kind, and had to hand-build a
  collection to be tested at all.
  
  A new `modules` option says which modules the world has:
  
  ```ts
  withMockFoundry({
    modules: [{ id: 'other-module', version: '1.2.0', url: 'https://github.com/o/r' }],
  });
  ```
  
  `get` still invents a handle for any id the code under test names, so nothing
  that worked before changes. A handle named by id alone gets a title equal to
  its id and version `1.0.0`.

### Patch Changes

- Updated dependencies [e781741]
  - @vttforge/types@0.9.0

## 0.12.0

### Minor Changes

- d08cd15: `MockFoundry` gained two members, `menus` and `keybindings`, so a hand-written
  stand-in for that interface no longer satisfies it. Add them, or type the
  stand-in as a partial.
  
  The mock was behind the types it ships beside. `@vttforge/types` describes
  `game.settings.settings`, `game.settings.registerMenu` and `game.keybindings`,
  so code calling them compiled and then threw under the mock. A module that
  registers a settings menu could not be loaded in a unit test at all.
  
  `withMockFoundry` now files every registered setting in `game.settings.settings`,
  keyed `namespace.key`, and normalises as it stores the way registration does: an
  unknown scope falls back to `client`, a missing default becomes `null`. Menus go
  to `game.settings.menus` through `registerMenu`, and `game.keybindings.register`
  records what a package binds. The handle exposes `menus` and `keybindings`
  beside `settings`.
  
  That registry is the only way to reach a setting belonging to a package you did
  not write, which is what anything that enumerates, reports on or copies a world
  needs.

### Patch Changes

- Updated dependencies [d08cd15]
  - @vttforge/types@0.8.0

## 0.11.0

### Minor Changes

- d4f7d5f: `FoundryContainer` gained four members, so a hand-written stand-in for that
  interface no longer satisfies it. Add them, or type the stand-in as a partial.
  
  The container harness can now run more than one world. `createWorld({ id, title })`
  declares a world on a system already installed, and `switchWorld(id)` launches
  it and waits until it is joinable. `worldId` says which world is running and
  `system` says which system it runs on; both follow a switch.
  
  Before this, the world was written once during boot by a private helper, so a
  test that had to compare two worlds had to run `docker` commands of its own.
  That is the case for any package that moves data between worlds.
  
  A switch restarts Foundry. A browser session on the old world is gone, and
  world-scoped state does not carry over: a module enabled in the first world
  starts disabled in the second.

## 0.10.0

### Minor Changes

- 762ce7c: `createMockConfig()` now gives every `documentClass` a working `create` and `createDocuments`. Each returns a mock document of that entry's kind. The class was empty before, so a test that called `CONFIG.Item.documentClass.create(...)` threw.

### Patch Changes

- Updated dependencies [762ce7c]
  - @vttforge/types@0.7.0

## 0.9.0

### Minor Changes

- 719fe57: The globals this package declares are typed. They were `any`, and that broke
  every scaffolded project that added the test helpers.
  
  Two `declare global` blocks naming one global have to agree on two things. This
  block got the first right and the second wrong. `var` rather than `const`, yes.
  The same type, no: this said `any` and the scaffolded templates say `Game`,
  `FoundryConfig` and the rest. `any` is not a free pass, and `tsc` stopped with
  six errors at once:
  
  ```
  error TS2403: Subsequent variable declarations must have the same type.
    Variable 'game' must be of type 'any', but here has type 'Game'.
  ```
  
  That fired the moment a reader added these helpers to a project scaffolded by
  `vttforge init`, which is the moment they most want them.
  
  Both sides now name the types `@vttforge/types` describes: `Game`,
  `FoundryConfig`, `FoundryConstants`, `HooksApi`, `UiApi` and the new
  `FoundryNamespace`.
  
  **Breaking:** a test that reads a member outside those types no longer
  compiles. `any` allowed anything. The two that turned up in this package's own
  tests are the kind you will see: `game.user` is `UserLike | null`, so reading
  `game.user.isGM` needs `game.user?.isGM`, and `scope` is required on a setting
  passed to `game.settings.register`. Narrow with a cast where the mock holds
  something the types do not describe.

### Patch Changes

- d64c940: A refused `docker` command now says what Docker said.
  
  `execFileSync` throws an Error whose message is the command line and whose
  reason sits in `stderr`. Printed raw that is forty lines of object dump with a
  stack through the helper and the reason buried in the middle. The reason is now
  the message.
  
  The port collision gets its own sentence, because it has an obvious fix and the
  raw wording hides it:
  
  ```
  Port 30001 is already taken, so Foundry could not start. A distinct `name` does
  not help, because every run publishes on the same default port. Pass `port` to
  give this one its own.
  ```
  
  Naming the container and the volume is not enough, and the first project built
  on this entry point hit exactly that against the SDK's own end-to-end
  container.
- Updated dependencies [dbd991a]
  - @vttforge/types@0.6.0

## 0.8.0

### Minor Changes

- 6ea8860: New entry point: `@vttforge/testing/container` boots a real Foundry in Docker,
  installs your build into it, and hands back the URL it answers on.
  
  Until now a package built on this SDK could test against mocks under Vitest, or
  against a world a person opened under Quench, and had nothing for the case in
  between: a CI job with no world, checking that the package it just built loads
  at all. The code that does this ran only inside this repo. It is published now.
  
  ```ts
  import { startFoundryContainer } from '@vttforge/testing/container';
  
  const foundry = await startFoundryContainer({
    acceptLicense: true,
    name: 'my-module-e2e',
    packages: [
      { kind: 'system', id: 'some-system', from: 'test/fixtures/system' },
      { kind: 'module', id: 'my-module', from: 'dist' },
    ],
  });
  
  try {
    await page.goto(foundry.baseUrl);
  } finally {
    foundry.stop();
  }
  ```
  
  Needs `docker` on the PATH, plus `FOUNDRY_LICENSE_KEY`, `FOUNDRY_USERNAME` and
  `FOUNDRY_PASSWORD` in the environment. Docker reads each by name, so no
  credential lands in an argument list.
  
  **You accept the licence, not this code.** Booting Foundry records an answer to
  its licence agreement. `startFoundryContainer` throws unless you pass
  `acceptLicense: true` or set `FOUNDRY_ACCEPT_LICENSE=1`. Read the agreement
  first.
  
  Two things the API is shaped around. Foundry scans its packages directory once,
  at startup, so `packages` installs before the world launches and a package
  added later needs `restart()`. And the container name, the volume and the world
  id all default, so two runs sharing a name fight over one container: name them
  per project.
  
  `stopFoundryContainer(name)` and `foundryContainerLogs(name)` do the same as the
  handle's `stop()` and `logs()`, for a teardown script running in its own process
  and for a boot that failed before there was a handle to hold.
  
  Nothing existing changes. The root, `/vitest` and `/quench` entries are
  untouched, and the new one is not re-exported from the root, because it reads
  `node:child_process` and would break a browser-side import of the package.

## 0.7.2

### Patch Changes

- Updated dependencies [547be4c]
  - @vttforge/types@0.5.0

## 0.7.1

### Patch Changes

- Updated dependencies [594195c]
  - @vttforge/types@0.4.0

## 0.7.0

### Minor Changes

- 770b51e: Type the Foundry globals: `game`, `ui`, `CONFIG`, `CONST` and `foundry.utils`.
  
  **What breaks.** `GameApi` is now `Game`, and `ActorConfig`, `ItemConfig` and
  `ConfigCollection` are now the one `DocumentConfig`. The old names still work
  and carry an `@deprecated` tag naming the replacement. `CONFIG.Combat` is a
  full `CombatConfig`, so code that assigned a bare `{ initiative }` object to it
  no longer compiles; assign to `CONFIG.Combat.initiative` instead.
  
  `@vttforge/types` now describes:
  
  - `Game`, with the settings API, `i18n`, `time`, the world collections, the
    compendium packs and the module handles.
  - `UiApi`, including `ui.notifications` and the sidebar.
  - `FoundryConfig`, with every document entry plus the ones a package writes in
    `init`: `statusEffects`, `TextEditor.enrichers`, `Dice`, `queries`.
  - `FoundryConstants`, with the real keys on the enumerations a package reads.
    `ACTIVE_EFFECT_CHANGE_PHASES`, `ACTIVE_EFFECT_EXPIRY_EVENTS` and
    `ACTIVE_EFFECT_DURATION_UNITS` are arrays, not records.
  - `FoundryUtils`: every member of `foundry.utils`, the geometry helpers
    included. The bare globals these replaced are gone in v14.
  
  Three options on `registerSystem` stopped being `unknown`:
  `actorDocumentClass`, `itemDocumentClass` and the two data model maps now take
  a class.
  
  `@vttforge/testing` gains `createMockConfig()`. A live Foundry has every
  `CONFIG` entry, so the type asks for all of them; a test that cares about one
  gets the rest from the factory.
  
  ```ts
  import { createMockConfig } from "@vttforge/testing/vitest";
  
  const CONFIG = createMockConfig({ statusEffects: { prone: { id: "prone" } } });
  CONFIG.Combat.initiative = { formula: "1d20" };
  ```

### Patch Changes

- Updated dependencies [7ce6a38]
- Updated dependencies [7ce6a38]
- Updated dependencies [770b51e]
- Updated dependencies [712edb3]
  - @vttforge/types@0.3.0

## 0.6.0

### Minor Changes

- 86b64fa: `withMockFoundry` hands out a module handle for any id, instead of an empty
  collection.
  
  A unit test has no module list, so whatever the code under test names is
  treated as installed and switched on. The handle is remembered, so writing an
  api on it and reading it back works the way it does in a world. Without this,
  anything touching `game.modules.get(id)` saw nothing and reported a module
  that is missing.

## 0.5.1

### Patch Changes

- f8ecf14: Plainer wording in the READMEs, the scaffolded project READMEs and the default messages of the `VTTF-NNNN` errors. No code change.

## 0.5.0

### Minor Changes

- 2224420: `withMockFoundry` now provides `CONFIG.statusEffects` as an object keyed by status id, the shape Foundry v14 exposes, instead of an empty array.

## 0.4.0

### Minor Changes

- 76fb4d5: `withMockFoundry` takes a `globals` option for anything outside the fixed set it installs.
  
  Foundry puts every document class on the global scope, and code under test reaches for them by name. `JournalEntry.create`, `Actor.create`, `ChatMessage.getSpeaker`. None of those were covered, so testing code that touched one meant saving and restoring the global by hand in every file.
  
  ```ts
  const foundry = withMockFoundry({
    globals: { JournalEntry: { create: vi.fn() } },
  });
  ```
  
  `restore()` clears them along with the rest, putting back whatever was there before, including nothing. Naming one of the built-ins overrides it rather than being overwritten by it.

## 0.3.3

### Patch Changes

- 8a7ade5: Declare the Foundry globals with `var` so a consumer's own declarations can coexist. A package that adds `@vttforge/testing` to a typechecked project already declares `foundry`, `game`, `CONFIG`, `Hooks` and `ui` for its own source, and two `declare global` blocks only merge when both use `var`. With `const` on either side `tsc` stopped with `TS2451: Cannot redeclare block-scoped variable`, which is what a real consumer hit the first time it tried to typecheck its tests. The scaffolding templates are corrected the same way.

## 0.3.2

### Patch Changes

- 9b8ca8c: Export the option and config interfaces that public functions already took: `MockDocumentOptions` and `MockFoundryOptions` from `@vttforge/testing`, `ActorConfig` and `ItemConfig` from `@vttforge/core`. They were reachable through the functions but could not be named.

## 0.3.1

### Patch Changes

- 7eeeb20: Rewrite the npm package descriptions to say what each package does today. `types` claimed full schema inference it does not have, `vite-plugin` claimed Handlebars HMR that lives in the dev loop, and `cli` did not mention `audit`.

## 0.3.0

### Minor Changes

- ae8dafb: `withMockFoundry` records sheets and enrichers.
  
  Registering a sheet through `registerSystem({ sheets })` goes via `foundry.applications.apps.DocumentSheetConfig`, which the mock did not have — so a consumer's boot test got "Foundry is not available" rather than a result. Enrichers landed on `CONFIG.TextEditor.enrichers` with no way to read them back.
  
  Both are now on the handle:
  
  ```ts
  const foundry = withMockFoundry();
  registerSystem({ id: 'my-system', sheets: [{ id: 'character', document: 'Actor', sheet: CharacterSheet }] });
  foundry.callHook('init');
  
  foundry.sheets.map((s) => s.key); // ['my-system.character']
  ```
  
  `key` is the assertion worth writing. Foundry saves it on every document whose owner picked the sheet and builds it from the class name, which a bundler is free to rename between builds — so pinning the key is pinning that the reader's choice survives your next release.
  
  `foundry.enrichers` reads back the namespaced id, pattern and `onRender`.

## 0.2.0

### Minor Changes

- 6a39f2a: First real release. It was a three-line placeholder.
  
  Two entry points, because the two kinds of test run in different places.
  
  `@vttforge/testing/vitest` installs the Foundry globals a package reaches for and hands back a handle that records what your code registered — hooks, settings, notifications — so a test can assert on what happened rather than only on what did not throw. Every `@vttforge/core` test built this by hand, differently each time; that is the problem it solves.
  
  `@vttforge/testing/quench` registers a batch inside a live world, for what a mock cannot answer: a sheet that really draws, a socket with two clients, a document that round-trips through the database.
  
  Also ships ambient declarations for the globals, since a test that mocks Foundry then reads `game.settings` otherwise gets "Cannot find name 'game'".

### Patch Changes

- 9305156: The ambient globals now arrive with the import.
  
  They shipped as a separate `@vttforge/testing/globals` export, documented for `compilerOptions.types`. That does not work: `types` entries resolve against package roots, not subpath exports, and a consumer following the README got `Cannot find type definition file`.
  
  Importing from `@vttforge/testing/vitest` declares them instead — the import a test already writes is the moment it needs them, and there is nothing to configure.
  
  Found by using the package from `@vttforge/core`.
- d015aee: Stop requiring Node 26 to install a browser package.
  
  Every package declared `engines.node: ">=26.0.0"`. Four of them — `core`, `styles`, `types` and `dev-module` — compile to ES2022 and run in the browser inside Foundry. They never touch Node, and the floor did nothing except stop anyone on Node 22 LTS from installing the SDK at all.
  
  Those four declare no engine now. `@vttforge/testing` drops to `>=22` — its Quench half runs in the browser too. `@vttforge/cli` and `@vttforge/vite-plugin` keep `>=26`, which is what they actually build against.

## 0.1.0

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

## 0.0.1

Initial placeholder release — package name reserved on npm. Implementation lands in v1.0.0.
