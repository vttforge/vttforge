# @vttforge/types

## 0.12.0

### Minor Changes

- e45e328: Code that compiled can stop compiling, because these types now follow Foundry v14:
  
  - `ChatMessageLike.timestamp` is `number | null`. The server stamps it after creation.
  - `CONFIG.ActiveEffect.phases` is an object keyed by phase id, not a list.
  - `CONFIG.TextEditor.inserts` is a list, not an object.
  - `DialogV2.confirm` resolves to `boolean | null`. It is `null` when the reader closes the dialog.
  - `action` on a header control is optional, because a control may carry only `onClick`.
  - `detachWindow()` and `attachWindow()` return a promise, so an override typed `void` fails.
  - The `get<Document>PlaceableContextOptions` hooks exist for placeable documents only.
  
  Also new: `render({ window: { detached: true } })` compiles, `game.users.activeGM` exists, and `createOrReplaceDocuments` is an optional static on document classes.

## 0.11.1

### Patch Changes

- 39ca019: READMEs led with `pnpm add`/`pnpm create` even though VTTForge's own
  toolchain has run on Bun since the pnpm-to-bun migration. Every install
  and scaffold example now leads with `bun`; the CLI's multi-package-manager
  detection stays real and unchanged, `pnpm`/`npm`/`yarn` still work and are
  listed as alternatives where they were already shown that way.

## 0.11.0

### Minor Changes

- 9b091fc: `ContextMenuEntry.onClick` was typed `(target: HTMLElement) => void` and Foundry
  calls it `(event, target)`. A handler written against the published type read
  the click event as though it were the row, so `target.dataset.entryId` was
  `undefined` and nothing was found.
  
  It takes both arguments now and returns `unknown`, so an async handler fits.
  `visible(target)` keeps the one argument it always had. Both receive the row the
  menu was opened on, not a document: resolve the document from the element's
  dataset.
  
  ```ts
  entries.push({
    label: 'MY_MODULE.Menu.open',
    visible: (target) => target.dataset.entryId !== undefined,
    onClick: (_event, target) => open(game.actors.get(target.dataset.entryId ?? '')),
  });
  ```
  
  This corrects 0.10.0, which added the v14 names with the wrong signature on one
  of them.

## 0.10.0

### Minor Changes

- 7f2a3e2: `ContextMenuEntry` described the v13 shape only, so a package following it
  wrote the three names Foundry removes in v16. `DocumentMembers` gained
  `testUserPermission`. Both break a hand-written stand-in for those interfaces.
  
  v14 renamed three fields on a context menu entry: `name` is `label`,
  `condition` is `visible`, `callback` is `onClick`. The old names still work and
  log a deprecation warning. Every field is optional now and both shapes compile,
  with the v13 three marked `@deprecated` so an editor says which to write.
  
  ```ts
  Hooks.on('getActorContextOptions', (_app, entries) => {
    entries.push({ label: 'MY_MODULE.Menu.open', visible: () => true, onClick: () => open() });
  });
  ```
  
  `testUserPermission(user, permission, options?)` asks whether a user has at
  least that level of access. `isOwner` answers the same question for the current
  user at the highest level; this answers it for any user and any level, which is
  what a package asks before it shows someone another person's document.

## 0.9.0

### Minor Changes

- e781741: Four members Foundry has and this package did not describe. Each was found by a
  module built on the published packages, and each is checked against a running
  Foundry v14 rather than taken from a document.
  
  `foundry.applications.instances` is the map of open applications, keyed by id.
  v13 removed `ui.windows` and this replaced it, and it is how a package finds
  its own window again:
  
  ```ts
  for (const app of foundry.applications.instances.values()) {
    if (app instanceof MyViewer) app.refresh();
  }
  ```
  
  The value is `object`, not a shape. A package narrows with `instanceof` and
  then has the class it wrote; `unknown` on the left of `instanceof` does not
  compile.
  
  `DialogV2.input` renders a form and hands back every field, where `prompt` asks
  one question and hands back one answer. `DialogV2.query` asks another client
  and waits for that client's answer. Both are on the class in v14, and a package
  using either had to cast.
  
  `JournalEntryLike`, `SceneLike` and `CombatLike` now carry the embedded-document
  writes. A journal owns its pages, a scene its tokens, a combat its combatants:
  reading those collections was typed and writing to them was not, so every
  `createEmbeddedDocuments` call went through a cast.

## 0.8.0

### Minor Changes

- d08cd15: `GameSettingsApi` gained `menus`, so a hand-written stand-in for that interface
  no longer compiles. Add `menus: new Map()`, or type the stand-in as a partial.
  
  Foundry keeps registered settings menus in `game.settings.menus`, keyed
  `namespace.key`, the same shape as `game.settings.settings`. The interface
  described the settings registry and not the menu one, so code reading it had to
  cast. `RegisteredSettingMenu` is the entry type.

## 0.7.0

### Minor Changes

- 762ce7c: Building a `FoundryConfig` or `DocumentConfig` object literal now needs a document class that carries `create` and `createDocuments`. A bare `class {}` no longer satisfies it. Assignment is unchanged: `CONFIG.Actor.documentClass = MyActor` still takes any class, because a system subclass rarely redeclares those statics.
  
  The reason is a defect. `documentClass` was typed `AnyClass`, so `CONFIG.Item.documentClass.create(...)` did not compile. Both scaffolded templates make that call. Nobody saw it because the template typecheck read a built copy of the types, not the source.
  
  `ChatMessage.getSpeaker({ actor })` now takes an actor with any schema. It took `ActorLike`, whose `system` defaults to an open record, so it rejected an actor whose `system` came from a data model class. `Combat#getCombatantsByActor` takes the same widened type. `AnyActorLike` names it, and `DocumentConstructor` names the other.

## 0.6.0

### Minor Changes

- dbd991a: `FoundryNamespace` types the `foundry` global, so a project stops writing its
  own.
  
  Until now every consumer hand-wrote an interface for it. The scaffolded
  templates ship one, and so did every project built on this SDK, each covering
  the members that project happened to use and each drifting from the others.
  Delete yours and import this instead:
  
  ```ts
  import type { FoundryNamespace } from '@vttforge/types';
  
  declare global {
    // `var`, not `const`: two blocks naming one global only merge as `var`.
    var foundry: FoundryNamespace;
  }
  ```
  
  It follows the same rule as the rest of the package: every member is one a real
  consumer reached for, not one that exists in Foundry. `foundry.utils` is
  `FoundryUtils`, which this package already described. `applications.api` names `ApplicationV2`, `DocumentSheetV2`, `DialogV2` and
  `HandlebarsApplicationMixin`, with the three dialog helpers typed apart because
  they return different things. The class namespaces spell out the names real
  consumers use and leave the rest reachable as `AnyClass | undefined`.
  
  The point is the misspelling. `foundry.data.feilds.StringField` stops
  compiling, and a wrong namespace path is the mistake that survives review and
  fails in front of a player.
  
  `PackageHandle` also gains `url` and `manifest`, both optional, both read off
  the manifest. They are what an update checker needs to find a package's release
  feed, and reading them used to mean a cast.
  
  Nothing existing changes. Every addition is new, and `@vttforge/core`
  re-exports them like the rest.

## 0.5.0

### Minor Changes

- 547be4c: `game.settings.settings` is typed. It is the map of every setting the world
  registered, keyed `namespace.key`, and the only way to reach settings that
  belong to a package you did not write. Read it to enumerate, report on or copy
  what a world holds.
  
  **Breaking:** `settings` is required on `GameSettingsApi`. Code that builds a
  settings object by hand, which in practice means a test fake, no longer
  compiles without it. Add `settings: new Map()` to the fake.
  
  The new `RegisteredSetting` type is `SettingConfig` plus the `id`, `namespace`
  and `key` that registration fills in.

## 0.4.0

### Minor Changes

- 594195c: `TokenObjectLike` now extends a new `PlaceableObjectLike`, which adds a required `id`. A hand-written stub that stood in for a token has to grow that field.
  
  Twelve hook names are gone, because Foundry never calls them: `drawObject`, `refreshObject`, `destroyObject`, `controlObject`, `hoverObject`, `drawLayer`, `tearDownLayer`, `activateLayer`, `deactivateLayer`, `pastePlaceableObject`, `getDocumentContextOptions` and `getPlaceableContextOptions`. Each names a family in Foundry's hook documentation. What fires is the name built from the document or the layer, so a listener bound to one of the twelve never ran. Bind to the real name instead: `drawToken`, `controlTile`, `drawTokenLayer`.
  
  `preRenderApplication` is now `preRenderApplicationV2`. Foundry dispatches that hook for every class in the chain, and the name that reaches the base carries the suffix.
  
  In their place, the real names are typed. `draw`, `refresh`, `destroy`, `control`, `hover` and `paste` take a placeable document name, and `draw`, `tearDown`, `activate` and `deactivate` take a layer name. A token hook hands you a `TokenObjectLike`, the rest hand you a `PlaceableObjectLike`, and `activate` exists only for the layers that take tools.
  
  Three audio hooks join them: `globalPlaylistVolumeChanged`, `globalAmbientVolumeChanged` and `globalInterfaceVolumeChanged`, one per channel, each carrying the new volume clamped to 0 through 1. `globalVolumeChanged` stays, and its type now says Foundry declares it and nothing fires it.
  
  Sixteen hooks Foundry fires and the map did not carry are in: the lighting, vision and environment hooks (`lightingRefresh`, `sightRefresh`, `visibilityRefresh`, `initializeLightSources`, `initializePriorityLightSources`, `initializeVisionMode`, `initializeVisionSources`, `initializeWeatherEffects`, `configureCanvasEnvironment`, `initializeCanvasEnvironment`, `initializeDynamicTokenRingConfig`), `rtcSettingsChanged`, and the three jQuery-era ones that v15 removes: `renderChatMessage`, `chatBubble` and `activateEditorLegacy`. `renderChatMessage` was inferring the ApplicationV2 render shape through the open `render` overload, which is not what it carries.
  
  Canvas groups and effect sources get the same treatment as layers: `draw` and `tearDown` over the eight groups, and `initialize<Source>Shaders` over the four sources that build shaders.
  
  New exported types: `PlaceableObjectLike`, `PlaceableDocumentName`, `PlaceableObjectMap`, `PlaceableHooks`, `CanvasLayerName`, `CanvasGroupName`, `InteractionLayerName`, `RenderedEffectSourceName`, `CanvasLayerLike` and `CanvasLayerHooks`.

## 0.3.0

### Minor Changes

- 7ce6a38: Type dice, chat, combat, scenes, tokens, the canvas and the ApplicationV2
  render surface.
  
  **What breaks.** `_prepareContext`, `_onRender` and `_getHeaderControls` on the
  sheet bases carry real types now. An override that declared `options: unknown`
  stops compiling at the `super` call, because `unknown` cannot be passed to a
  typed parameter. Name the type instead:
  
  ```diff
  -  override async _prepareContext(options: unknown): Promise<Record<string, unknown>> {
  +  override async _prepareContext(
  +    options: ApplicationRenderOptions,
  +  ): Promise<ApplicationRenderContext> {
  ```
  
  Both types come from `@vttforge/core`. `postRoll` returns a `ChatMessageLike`
  rather than `unknown`.
  
  New in `@vttforge/types`:
  
  - `RollLike`, `RollConstructor`, `DieTermLike`, `DiceTermResult`. `total` is
    `number | undefined`, because a roll has none before `evaluate()` resolves.
    `toMessage` takes `messageMode`; `rollMode` is there and tagged deprecated,
    which is what Foundry did in v14.
  - `ChatMessageLike`, `ChatSpeakerData`, `ChatMessageConstructor`.
  - `CombatLike`, `CombatantLike`, `CombatHistoryData`.
    `getCombatantsByActor` and `getCombatantsByToken` return arrays, as they do
    since v14.
  - `SceneLike`, `LevelLike`, `TokenDocumentLike`, `TokenObjectLike`, `CanvasApi`.
    A scene's background lives on a Level in v14, and the types say so. A token
    carries `level` and `depth`.
  - `JournalEntryLike`, `MacroLike`, `FolderLikeDocument`.
  - The render surface: `ApplicationConfiguration`, `ApplicationRenderOptions`,
    `ApplicationRenderContext`, `ApplicationPosition`, `ApplicationTab`,
    `ApplicationTabsConfiguration`, `HandlebarsTemplatePart`,
    `ApplicationHeaderControlsEntry`, `ApplicationClickAction`.
  
  `game.messages`, `game.scenes`, `game.combats`, `game.combat`, `game.journal`,
  `game.macros` and `game.folders` now hand back the document they hold.
  
  `unknown` left on the public surface of `@vttforge/core`: 7, down from 37. Each
  one is a generic of ours, not a Foundry type: a field's `initial` and
  `validate`, the `FieldInstance` brand, the `OnHook` target, and the socket
  payload the consumer defines.
- 7ce6a38: Type the hooks by name.
  
  ```ts
  Hooks.on("createActor", (actor, options, userId) => {
    actor.name;        // string
    options.render;    // boolean | undefined
    userId;            // string
  });
  ```
  
  No annotation on any parameter. The name supplies them.
  
  **What breaks.** `HooksApi` used to take a type argument for the listener's
  arguments (`Hooks.on<[Actor]>(...)`). It no longer does: the name decides. Drop
  the type argument and the callback infers.
  
  `HookMap` holds every hook name Foundry ships. Three families are generated
  rather than listed, because Foundry builds their names:
  
  - `create<Document>`, `update<Document>`, `delete<Document>` and the `pre`
    forms, for all 30 document types. A `pre` hook may return `false` to cancel.
  - `get<Document>ContextOptions` and `get<Document>PlaceableContextOptions`.
  - `render<Class>`, `preRender<Class>` and `close<Class>`, which fall to the
    application shape, since a package names those after its own classes.
  
  A name nobody declared stays open, so `Hooks.callAll("my-module.thing", ...)`
  still compiles.
  
  `DocumentTypeMap` is the lookup from a document name to its type, exported so a
  package can reuse it.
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
- 712edb3: Type the documents the bases hand you.
  
  `@vttforge/types` now describes the document surface: `DocumentMembers`,
  `ActorLike`, `ItemLike`, `ActiveEffectLike`, `FolderLike`, `EmbeddedCollection`
  and `TypeDataModelMembers`. Core re-exports all of them.
  
  Three places that returned `unknown` now return a document:
  
  - `this.document` on an actor or item sheet. Reading `name`, `system` or
    calling `update()` no longer needs a cast.
  - The drop hooks. `onDropItem`, `onDropActor`, `onDropFolder` and
    `onDropActiveEffect` hand over the document that was dropped.
  - `this.parent` inside a `BaseTypeDataModel`. It did not compile before.
  
  Both sheet factories take the document type, so the schema follows through.
  `ActorLike` takes the item type too, which keeps `actor.items` typed:
  
  ```ts
  type CharacterActor = ActorLike<CharacterSystem, ItemLike<GearSystem>>;
  
  class CharacterSheet extends BaseActorSheet<CharacterActor>() {
    async _prepareContext(options: unknown) {
      const level = this.document.system.level; // number
      return { ...(await super._prepareContext(options)), level };
    }
  }
  ```
  
  The member list came from the systems and modules already ported to the SDK:
  each one is a member their sheets and drop handlers read. Reaching past it is
  still a cast.

## 0.2.1

### Patch Changes

- f8ecf14: Plainer wording in the READMEs, the scaffolded project READMEs and the default messages of the `VTTF-NNNN` errors. No code change.

## 0.2.0

### Minor Changes

- e0941e2: `@vttforge/types` now holds the Foundry surface the base factories stand on: `ApplicationV2Members`, `DocumentSheetV2Members` and `VttforgeClass`. `@vttforge/core` depends on it and re-exports the same names, so nothing changes for a system that imports from core.

## 0.1.3

### Patch Changes

- 7eeeb20: Rewrite the npm package descriptions to say what each package does today. `types` claimed full schema inference it does not have, `vite-plugin` claimed Handlebars HMR that lives in the dev loop, and `cli` did not mention `audit`.

## 0.1.2

### Patch Changes

- 578ba31: Bring the package READMEs in line with what shipped. `core`, `styles`, `types` and `vite-plugin` still described themselves as v0.0.1 placeholders with "planned" features; `cli` did not mention `audit`.
- ae724e3: Read the exported `VTTFORGE_*_VERSION` constants from `package.json` at build time. They were hardcoded and had fallen behind — `vttforge --version` printed `0.1.0` on the 0.5 line.

## 0.1.1

### Patch Changes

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

Initial placeholder release — package name reserved on npm. Real type surface lands in v1.0.0.
