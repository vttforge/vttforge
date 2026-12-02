# @vttforge/testing

Helpers for testing Foundry VTT packages.

Three entry points, one for each place a test can run.

## `@vttforge/testing/vitest`

Runs in CI against mocked globals. Covers everything up to the moment a window
renders: data models, settings, hook registration, migrations, document
updates.

```ts
import { createMockActor, withMockFoundry } from '@vttforge/testing/vitest';

const foundry = withMockFoundry();
registerMyModule();

foundry.callHook('init');
expect(foundry.settings[0].key).toBe('cacheSize');

foundry.restore();
```

`withMockFoundry` installs `foundry`, `game`, `CONFIG`, `Hooks`, `ui` and
`CONST`, and hands back a handle that records what your code registered: hooks,
settings, settings menus, keybindings, sheets, enrichers and notifications.
`restore()` puts every global back, including deleting the ones that never
existed.

Registered settings also land in `game.settings.settings`, the registry Foundry
keys by `namespace.key`. That map is the only way to reach a setting belonging
to a package you did not write, so a module that enumerates, reports on or
copies what a world holds reads it:

```ts
const foundry = withMockFoundry();
game.settings.register('some-system', 'schemaVersion', {
  scope: 'world',
  config: false,
  type: String,
  default: '1.0.0',
});

const entry = game.settings.settings.get('some-system.schemaVersion');
expect(entry?.scope).toBe('world');
```

Registration normalises as it stores, the way Foundry does: an unknown scope
falls back to `client`, and a missing default becomes `null`. Menus land in
`game.settings.menus` the same way.

Anything else your code reads goes in `globals`. Foundry puts every document
class on the global scope, and the fixed set above does not include them:

```ts
const foundry = withMockFoundry({
  globals: { JournalEntry: { create: vi.fn() } },
});
```

`restore()` clears those too.

The mock documents behave like real ones where it counts: `update` merges rather
than replacing, and dotted paths expand. A mock that replaces lets a test pass
while the real thing drops every sibling key.

### What the mock refuses

A mock that accepts what Foundry refuses lets a test pass on code that fails in
a world. These cases fail in the mock too:

- `Hooks.call` stops at the first listener that returns `false` and returns
  `false`. `Hooks.callAll` runs them all. When a listener throws, both log the
  error with `console.error` and go on to the next listener, as Foundry does.
  `callHook` on the handle does not catch: the error reaches your test.
  `Hooks.once` runs once, and `Hooks.off(name, idOrFunction)` removes a listener.
- `create` and `createDocuments` on `createMockConfig()` classes read `_id` only
  with `{ keepId: true }`. A repeated id then rejects with "The _id [x] already
  exists within the Item collection". A repeat inside one `createDocuments`
  call rejects the whole call and creates nothing. Ids in `game.actors` and
  `game.items` count as taken. The mock does not check the id format. Each call
  to `createMockConfig()` starts with no ids taken.
- `game.settings.set` throws for a setting that was never registered. It
  rejects a `world` setting when the user is not a GM. It runs the setting's
  `onChange` on the first write and then only when the value changed: `onChange(value, options)` for a
  client setting and `onChange(value, options, userId)` for a world setting.
  The default user is a GM.

`foundry.data.operators` holds `ForcedDeletion` and `ForcedReplacement`, with
the globals `_del` and `_replace(value)`. A mock document's `update` applies
them. `foundry.utils.mergeObject` merges deeply, in place, and takes
`inplace`, `insertKeys`, `insertValues`, `overwrite`, `recursive`,
`enforceTypes` and `applyOperators`.

`game.users` takes a `users` list and answers `get`, `find`, `filter`,
iteration and `activeGM`: the active GM with the highest `role`, then the
lowest id, or `null`. A GM has role 4 and a player role 1 unless the entry
sets `role`. The current user is always in the list. An entry with its id is
merged into `game.user`, and the `user` option wins on a conflict.
`CONFIG.queries` is an object. `createMockConfig()` fills `ChatMessage.modes`
with `public`, `gm`, `blind`, `self` and `ic`, sets `ActiveEffect.phases` to an
empty object and `TextEditor.inserts` to an empty array.

### Naming the globals

A test that reads `game.settings` would otherwise get "Cannot find name
'game'". Importing from this entry declares them, so there is nothing to
configure.

## `@vttforge/testing/quench`

Runs inside a live world, for what a mock cannot answer: a sheet that really
draws, a socket with two clients, a document that round-trips through the
database.

```ts
import { registerBatch } from '@vttforge/testing/quench';

registerBatch('my-module.sheets', ({ describe, it, assert }) => {
  describe('character sheet', () => {
    it('renders', async () => {
      const actor = await Actor.create({ name: 'T', type: 'character' });
      await actor.sheet.render(true);
      assert.ok(actor.sheet.rendered);
      await actor.delete();
    });
  });
});
```

Safe to call at module scope: it waits for `quenchReady`. Code that assumes
Quench has already loaded registers a batch that never appears. Outside
Foundry it is a no-op, so a file holding both kinds of test can still be
imported by the vitest run.

## `@vttforge/testing/container`

Boots a real Foundry in Docker, installs your build into it, and leaves it on
the join screen. For the questions a mock cannot answer and Quench cannot
reach: whether the manifest you ship is the one Foundry reads, what a migration
does to stored documents, whether the package loads at all.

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
  // drive foundry.baseUrl with Playwright, or fetch it directly
} finally {
  foundry.stop();
}
```

Needs `docker` on the PATH, and `FOUNDRY_LICENSE_KEY`, `FOUNDRY_USERNAME` and
`FOUNDRY_PASSWORD` in the environment. They are handed to Docker by name, so no
credential is written into an argument list. The first run downloads Foundry
and takes a couple of minutes; later runs reuse the data volume.

### You accept the licence

Booting Foundry records an answer to its licence agreement. This code will not
answer it for you: `startFoundryContainer` throws unless you pass
`acceptLicense: true` or set `FOUNDRY_ACCEPT_LICENSE=1`. Read the agreement
first.

### Two things the API makes you notice

Foundry scans its packages directory once, at startup. `install()` copies a
package in; it becomes visible after `restart()`. That is why `packages` is an
option on `startFoundryContainer`, which installs before the world launches.

The container name, the volume, the port and the world id all default, and two
runs sharing any of them collide. Name them when a project runs more than one,
or runs alongside another project's. The port is the one that catches people:
a distinct `name` does not help, because every run publishes on the same
default. When the bind fails the error says so and names the option.

### A second world

Foundry runs one world at a time. `createWorld` declares another, `switchWorld`
launches it.

```ts
foundry.createWorld({ id: 'second', title: 'Second world' });
await foundry.switchWorld('second');
```

A switch restarts Foundry, so a browser session on the old world is gone and a
test driving one joins again. World-scoped state does not carry over either: a
module enabled in the first world starts disabled in the second. That is what
the second world is for when a package moves data between them.

`foundry.worldId` and `foundry.system` follow the switch.

`stopFoundryContainer(name)` and `foundryContainerLogs(name)` do the same as
the handle's `stop()` and `logs()`, for a teardown script in its own process
and for a boot that failed before there was a handle.

## What to test where

Anything before `_renderHTML` is testable in Vitest. Real rendering belongs to
Quench. What only a whole Foundry can answer belongs to the container. There is no helper that mounts a sheet against a mock actor and
returns its HTML, and none is planned: a copy of the Application framework
inside a mock renders something like Foundry, so a test that passes against the
copy says nothing about the real one.
