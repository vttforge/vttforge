# Sockets

`registerSocket()` sets up the two ways a package talks to the other clients:
one-way messages, and questions for the Gamemaster's client.

```js
import { fields, registerSocket } from '@vttforge/core';

const socket = registerSocket({
  id: 'my-module',
  kind: 'module',

  messages: {
    // Runs on every other client when a Gamemaster sends it.
    turnToPage: ({ page }) => viewer.goToPage(page),
  },

  requests: {
    // Runs on the Gamemaster's client, whoever asked. Check what they sent,
    // then who they are.
    useItem: {
      input: () => {
        const f = fields();
        return {
          actorId: new f.StringField({ required: true, blank: false }),
          itemId: new f.StringField({ required: true, blank: false }),
          count: new f.NumberField({ required: true, nullable: false, integer: true, min: 1, initial: 1 }),
        };
      },
      run: async ({ actorId, itemId, count }, { user }) => {
        const actor = game.actors.get(actorId);
        if (!user || !actor?.testUserPermission(user, 'OWNER')) return null;
        const item = actor.items.get(itemId);
        if (!item) return null;
        const left = Math.max(0, item.system.quantity - count);
        await item.update({ 'system.quantity': left });
        return left;
      },
    },
  },
});

await socket.emit('turnToPage', { page: 12 });
const left = await socket.askGm('useItem', { actorId, itemId });
```

Call it once, from `onSetup` or `onReady`. Registering twice means every
message runs its handler twice, and Foundry will not warn you.

Add `"socket": true` to the manifest. Without it Foundry accepts the emit and
delivers nothing, silently. `registerSocket` reads the manifest and throws
[VTTF-0012](../errors/VTTF-0012) instead.

## The two directions

`emit` is one-way. A Gamemaster turns everyone's page, a client is told to
warm a cache. Nothing comes back, and nothing waits.

`askGm` is a question with an answer. A player cannot write to a world
document, so they ask the Gamemaster's client to do it and get the return
value back. It rides on Foundry's queries rather than the socket, because a
query returns a value and reports a failure. A Gamemaster calling `askGm`
runs the handler directly, with no round trip, which is why it still works in
a world where the Gamemaster is alone.

## A request runs with the Gamemaster's rights

Any player can send any request, with any payload. The handler then runs on the
Gamemaster's client, where nothing stops it. So the handler is the check:

- Read `user` from the second argument. The server fills it in, so a player
  cannot claim to be someone else.
- Ask whether that user may do this: `document.testUserPermission(user, 'OWNER')`,
  or a rule of your game the Gamemaster's client can verify.
- Declare what the payload looks like with `input`, below.
- Write fields you name yourself. Passing a payload straight into `update()` or
  `createEmbeddedDocuments()` lets the player choose what gets written.

## The payload's shape

`input` is a schema, written with the same `fields()` as a data model. The
payload is checked before `run` sees it, and TypeScript types `run`'s first
argument from it.

Nothing is converted to fit. A form turns `"5"` into `5` and clamps a number to
its range. A payload comes from another client, so one that does not match is
refused:

| The payload has | What happens |
| --- | --- |
| A value of the wrong type, out of range, or not among `choices` | Refused |
| A key missing | The field's initial value is used: your `initial`, or the field's own, such as `''` for a string. Refused when the field does not allow that value, as with `blank: false` or a number with `nullable: false` |
| A string with spaces around it | Trimmed. Only spaces counts as blank |
| A key the schema does not name | Dropped |
| A key such as `"hp.value"`, `"-=hp"` or `"==hp"`, or an operator such as `_del` | Refused. Foundry would act on it |

A uuid has a dot in it, so it cannot be a key. Send a list of entries, each with
its `uuid`.

A refused request rejects the sender's `askGm` with
[VTTF-0018](../errors/VTTF-0018), which names the field. A refused message is
dropped, with a warning in the receiving client's console.

An `HTMLField` checks that the value is a string. It does not clean the HTML.
Foundry does that when a document is saved, so put the value in a document, not
straight into the page.

`input` is optional, and works on `messages` too. Without it the payload is
whatever the sender sent, and a type you write on it is a guess. It checks the
shape and nothing else: whether this user may do this to that actor is still
yours to ask.

## Who may send what

A handler is a function, or an object when you need the `from` option:

```js
messages: {
  turnToPage: ({ page }) => viewer.goToPage(page),
  warmCache: { from: 'anyone', run: ({ url }) => cache(url) },
}
```

`from` defaults to `'gm'`. A message from anyone else is dropped, with no
notification: a player should learn nothing from a message that was not meant
to reach them. Use `'anyone'` only for messages that touch the receiving
client and nothing else, and treat the payload as something the sender chose.

The check reads the sender id Foundry's server appends to every relayed
message. That id comes from the authenticated session. A sender id written
into the payload proves nothing, so it is never read.

## Who receives it

```js
await socket.emit('turnToPage', { page: 12 });                  // everyone
await socket.emit('turnToPage', { page: 12 }, { to: [userId] }); // those users
await socket.emit('turnToPage', { page: 12 }, { self: false });  // not this client
```

The sender's handler runs too. Foundry never delivers a message back to
whoever sent it, so without that a Gamemaster alone in a world sees nothing
happen, and there is no way to tell that apart from a bug. `self: false` turns
it off when the sender must not act on its own message.

The sender's own id is dropped from `to` before sending, so naming yourself
does not make the handler run twice.

## What a handler is told

The second argument carries the sender:

| Field | What it is |
| --- | --- |
| `user` | The sending user, looked up from the id the server supplied |
| `userId` | That id. Empty when this client sent the message itself |
| `local` | `true` when this is the sender's own copy |

## When no Gamemaster is connected

`askGm` throws [VTTF-0013](../errors/VTTF-0013). There is nowhere for the work
to run, and a player's write would be refused. Check first when you would
rather say something than throw:

```js
if (!socket.isGmOnline()) {
  ui.notifications.warn('A Gamemaster has to be online for this.');
  return;
}
```

## Systems

The same call, with `kind: 'system'`. The only difference is the channel,
`system.<id>` instead of `module.<id>`, and which manifest carries
`"socket": true`.

## Before you reach for this

Many sockets exist only to avoid several writes in a row. `modifyBatch` sends
them in one request, all applied or none, and needs no socket at all:

```js
await foundry.documents.modifyBatch([
  { action: 'update', documentName: 'Actor', updates: [{ _id: actor.id, 'system.hp.value': 3 }] },
  { action: 'create', documentName: 'Item', data: [{ name: 'Loot', type: 'loot' }], parent: actor },
]);
```

The caller still needs permission for every operation, so a player-initiated
write still goes through `askGm`.
