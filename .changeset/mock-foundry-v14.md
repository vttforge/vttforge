---
'@vttforge/testing': minor
---

A test that passed against the mock can now fail, because the mock refuses what Foundry refuses. `create` and `createDocuments` on `createMockConfig()` classes no longer read `id`, and read `_id` only with `{ keepId: true }`: `create({ id: 'x' })` now gets a new id. A repeated id rejects, and a repeat inside one `createDocuments` call rejects the whole call. `game.settings.set` throws for a key that was never registered and rejects a `world` setting for a non-GM user. `onChange` runs on the first write and then only when the value changed. `Hooks.call` stops at the first listener that returns `false`. `Hooks.call` and `Hooks.callAll` log a listener's error and go on, and `callHook` still throws. `Hooks.once` runs once and `Hooks.off` removes a listener. The default user is still a GM.

Other changes that can break a test: `game.user` gains `role` and `active`. `RecordedHook` gains a required `id`, and `Hooks.on` returns that id. `ActiveEffect.phases` is an object, not an array. `game.users` always holds the current user, and a `users` entry with its id is merged into `game.user`.

The mock also gains what code under test reads. `foundry.data.operators` and the globals `_del` and `_replace` exist, and a mock document's `update` applies them. `foundry.utils.mergeObject` merges deeply and takes `inplace`, `insertKeys`, `insertValues`, `overwrite`, `recursive`, `enforceTypes` and `applyOperators`. `withMockFoundry` takes a `users` list for `game.users`, with `role` and `activeGM`, and sets `CONFIG.queries`. `MockUserOptions` is exported. `createMockConfig()` fills `ChatMessage.modes` and makes `TextEditor.inserts` an array.
