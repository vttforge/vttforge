---
"@vttforge/types": minor
"@vttforge/testing": patch
---

Code that compiled can stop compiling, because these types now follow Foundry v14:

- `ChatMessageLike.timestamp` is `number | null`. The server stamps it after creation.
- `CONFIG.ActiveEffect.phases` is an object keyed by phase id, not a list.
- `CONFIG.TextEditor.inserts` is a list, not an object.
- `DialogV2.confirm` resolves to `boolean | null`. It is `null` when the reader closes the dialog.
- `action` on a header control is optional, because a control may carry only `onClick`.
- `detachWindow()` and `attachWindow()` return a promise, so an override typed `void` fails.
- The `get<Document>PlaceableContextOptions` hooks exist for placeable documents only.

Also new: `render({ window: { detached: true } })` compiles, `game.users.activeGM` exists, and `createOrReplaceDocuments` is an optional static on document classes.
