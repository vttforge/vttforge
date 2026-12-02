---
'@vttforge/testing': minor
---

A test that passed against the mock can now fail, because the mock refuses what Foundry refuses. `Hooks.call` stops at the first listener that returns `false`. `Hooks.once` runs once and `Hooks.off` removes a listener. `create` and `createDocuments` on `createMockConfig()` classes ignore `_id` unless you pass `{ keepId: true }`, and reject a repeated id. `game.settings.set` rejects a `world` setting for a non-GM user. The default user is still a GM.

The mock also gains what code under test reads. `foundry.data.operators` and the globals `_del` and `_replace` exist, and a mock document's `update` applies them. `foundry.utils.mergeObject` merges deeply and takes `inplace`, `insertKeys`, `insertValues`, `overwrite`, `recursive`, `enforceTypes` and `applyOperators`. A setting's `onChange` runs after `set`. `withMockFoundry` takes a `users` list for `game.users`, with `activeGM`, and sets `CONFIG.queries`. `createMockConfig()` fills `ChatMessage.modes`, makes `ActiveEffect.phases` an object and `TextEditor.inserts` an array.
