---
"@vttforge/core": patch
---

Dragging works between sheets. An item dragged off a sheet built on `BaseActorSheet` could not be dropped on another one, because the base wrote a format Foundry does not read. Foundry's own `_onDragStart` runs now.

A drop on a sheet with a `dropSelector` is handled once. The sheet's listener and Foundry's both ran before, which logged an error and could add the item twice. The same goes for a `DRAG_DROP` entry with its own `drop` callback: only that callback runs.

A sheet with `MODES` shows one mode toggle in its header menu instead of two.

`migrations.run()` and the keywords journal do their work on the active Gamemaster's client only. With two Gamemasters online, both clients migrated the same world. `createMigrationRunner` takes `confirm`, which is asked before the first write and can stop the run. Use it to ask for a backup.

`subTypeDocuments()` and `convertSubTypes()` find the items that actors and unlinked tokens carry, not only the ones in the sidebar.

`BaseTypeDataModel().migrateData` takes Foundry's second argument, so `super.migrateData(data, options)` compiles and reaches Foundry.

`_onDropItem` and its siblings are typed for what v14 passes: the document. Override `onDropItem` as before.
