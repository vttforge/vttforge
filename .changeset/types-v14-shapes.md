---
"@vttforge/types": minor
"@vttforge/testing": patch
---

Types follow what current Foundry v14 holds.

Three of them can stop code that compiled: `ChatMessageLike.timestamp` is `number | null`, because the server stamps it after creation. `CONFIG.ActiveEffect.phases` is an object keyed by phase id, not a list. `CONFIG.TextEditor.inserts` is a list, not an object.

The rest only accept more. `render({ window: { detached: true } })` compiles, `detachWindow()` and `attachWindow()` return their promise, a header control may carry only `onClick`, `game.users.activeGM` exists, and `createOrReplaceDocuments` is there as an optional static. The `get<Document>PlaceableContextOptions` hooks exist for placeables only.
