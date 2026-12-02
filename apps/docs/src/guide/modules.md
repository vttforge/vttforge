# Modules

A module contributing its own Actor or Item subtype is the supported extension
point, and it has three parts that must agree.

## 1. Declare it in the manifest

```jsonc
// module.json
{
  "id": "my-module",
  "documentTypes": {
    "Item": { "pdf": { "htmlFields": ["description"] } }
  }
}
```

## 2. Register it under the prefixed key

Foundry files a module's subtype under `<module-id>.<type>`. Bare keys belong
to the system.

```ts
import { moduleSubType, registerModule } from '@vttforge/core';

const MODULE_ID = 'my-module';
export const PDF_TYPE = moduleSubType(MODULE_ID, 'pdf'); // 'my-module.pdf'

registerModule({
  id: MODULE_ID,
  itemDataModels: { pdf: PdfData }, // prefixed for you
});
```

A module must not set `CONFIG.Actor.documentClass` or the initiative formula,
and must not assign `CONFIG.statusEffects`. Those belong to the running
system, and a module that touches them breaks every world it is installed in.
A module may add a condition of its own, and `statusEffects` does that by id,
prefixed so it cannot collide with the system's.

## 3. Register the sheet for the prefixed type

```ts
registerModule({
  id: MODULE_ID,
  itemDataModels: { pdf: PdfData },
  sheets: [{ id: 'pdf', document: 'Item', sheet: PdfSheet, types: [PDF_TYPE], makeDefault: true }],
});
```

Register here rather than calling Foundry's `registerSheet` yourself. Foundry
derives the key it saves on each document from the sheet's class name, and a
bundler renames classes between builds; see
[Sheets](./sheets#why-the-id-is-not-optional).

## Keep the type key in its own module

The sheet, the API, the enricher, anything that looks documents up: they all
use the subtype key. Put it somewhere none of them has to import the entry
point for:

```ts
// constants.ts
export const MODULE_ID = 'my-module';
export const PDF_TYPE = moduleSubType(MODULE_ID, 'pdf');
```

Importing it from your entry point closes a cycle that works right up until
something reads the key while the modules are still evaluating.

## Text enrichers

An enricher turns a pattern in any rich text field (chat, journals, item
descriptions) into markup:

```ts
registerModule({
  id: MODULE_ID,
  enrichers: [
    {
      id: 'link',
      pattern: /@PDF\[(.+?)\]\{(.+?)\}/g,
      enricher: async (match) => {
        const anchor = document.createElement('a');
        anchor.textContent = match[2] ?? '';
        return anchor;
      },
      onRender: (element) => {
        // Bind listeners here. It runs every time enriched content lands in
        // the DOM.
      },
    },
  ],
});
```

`CONFIG.TextEditor.enrichers` is a plain array, so you could push to it
yourself. Register here instead: that array has four ways to take an entry and
then do nothing with it, none of them reported.

`onRender` without an `id` never fires. Foundry wraps enriched output in a
custom element only when both are present, and only the wrapper fires the
callback. The text still enriches, so the markup looks right and only the
behaviour is missing. Registering through VTTForge always supplies an id.

A duplicate `id` silently loses. The wrapper stores the id as an attribute and
finds the enricher back with `find`, and the first match wins. Two packages
both using `link` means the first one's `onRender` runs against the second
one's markup, and it only reproduces in a world with both installed. Ids are
namespaced to your package, and a repeat within your own package is refused.

A pattern without the `g` flag throws. Enrichment matches with `matchAll`,
which rejects a non-global regex, and that throw is outside the handler Foundry
wraps enrichers in. VTTForge checks the flag when you register.

`registerSystem` takes the same option.

## Talking to the other clients

A module that shows the table something, or that lets a player change what
only a Gamemaster may change, needs the socket. That is
[its own page](./sockets), because the parts that go wrong there are not the
parts the API docs describe.

## The module api

`game.modules.get(id).api` is where a module publishes what other modules and
macros may call. Hand it to `registerModule` and it is written during `init`,
before any CONFIG mutation:

```js
registerModule({
  id: 'my-module',
  api: {
    createNote: (name) => Item.implementation.create({ name, type: NOTE_TYPE }),
  },
});
```

It is written at the top of `init`, before your own `onBeforeInit` and before
any CONFIG mutation. The hook is the part people get wrong: publish it later
and anything that looked during its own `init` found nothing, with no way to
tell why.

### Reading someone else's

```js
import { moduleApi, requireModuleApi, isModuleActive } from '@vttforge/core';

const optional = moduleApi('other-module');       // undefined when unavailable
const required = requireModuleApi('other-module'); // throws, and says which
```

`game.modules.get(id)?.api` collapses four situations into `undefined`: no
such module, installed but switched off, on but publishing nothing, or on and
publishing an older shape than you need. A module that guesses wrong tells its
user to install something they already have. `requireModuleApi` throws
[VTTF-0014](../errors/VTTF-0014) naming which of the three it was.

Read from `onSetup` or later, never from `init`. Nothing orders one package's
`init` against another's, so a read during `init` finds an api that is not
published yet and cannot tell that apart from a module that publishes none.
`onSetup` is the first point where every package has finished its `init`.

The type argument is your claim about the shape. Nothing checks it: the other
module's types are not yours to import. Write down what you use and treat the
result the way you would any other value crossing a boundary.

## Before the module goes away

A module's sub-types travel with the module. Switch it off and every document
using one is marked invalid: visible in the world, not editable, holding data
nothing can read. Uninstall it and they are stranded for good.

So ship a way out. Two calls:

```js
import { subTypeDocuments, convertSubTypes } from '@vttforge/core';

// What a user would lose by removing this module.
const count = subTypeDocuments({ id: 'my-module', document: 'Item', type: 'note' }).length;

// Turn each one into a plain Item and lose nothing.
const { converted, failed } = await convertSubTypes({
  id: 'my-module',
  document: 'Item',
  type: 'note',
});
```

For items, both calls cover the sidebar, the items actors carry and the items an
unlinked token added or changed. Neither looks in compendiums.

Put it behind a settings button or a macro, and run it as a Gamemaster: these
are world documents.

`to` defaults to `base`, which every document class has and no package owns,
so it survives anything else being uninstalled too. `system` decides what the
converted document keeps, and defaults to what it already had. A core type
stores that as a plain object, so the data is still there even where nothing
reads it. `changes` sets anything else in the same update, such as a name.

The conversion is one update per document, in place. The id survives, and so
do the flags, the folder, the ownership and the embedded documents. Nothing is
deleted and recreated.

### Why not do it by hand

`document.update({ type: 'base' })` is refused. Foundry answers that a type
may only change when `system` is replaced with a `ForcedReplacement` operator,
and it drops the whole update, so a call that also renamed the document loses
the rename as well.

Creating a replacement with `keepId` while the original is still there is
refused in current v14 builds. Earlier ones overwrote the original with no
error and no way back.

## Adding UI to someone else's application

Most of what a module does is put something of its own inside an application
it does not own. There is no API for that: you bind the render hook, find a
node, and insert.

```js
import { inject } from '@vttforge/core';

const off = inject({
  id: 'my-module',
  name: 'generator',
  hook: 'renderActorDirectory',
  into: '.directory-header',
  position: 'after',
  when: () => game.user.isGM,
  render: () => {
    const button = document.createElement('button');
    button.textContent = 'Generate';
    button.addEventListener('click', () => generate());
    return button;
  },
});
```

Foundry re-renders an application whenever its document changes, so that code
runs again and again. The insert repeats, and every module solves it by hand.
`inject` marks what it inserted with `data-vttforge-injection="<id>.<name>"`
and removes the previous one first, so ten renders leave one node. Two
packages using the same `name` do not collide, because the marker carries the
package id.

`render` returning `null` inserts nothing and still clears what the last
render left, which is how a feature turns itself off.

`before`, `after` and `replace` need `into`. Without it the anchor is the
application's own element, so the node would land outside the window, where
the next render cannot find it again and inserts a second one. `replace` there
would take the whole application away. VTTForge refuses the combination with
VTTF-0016 rather than letting it run.

The returned function unbinds the hook. Call it when the feature is switched
off; leaving it bound means the injection comes back on the next render.

| Option | What it does |
| --- | --- |
| `hook` | The render hook. Render hooks fire once per class in the chain, so a base class name catches every sheet and an exact class name catches one |
| `into` | Selector for the node to insert around, searched inside the rendered element. Left out, the rendered element itself |
| `position` | `append` (default), `prepend`, `before`, `after` or `replace`. The last three need `into` |
| `when` | Skip the injection. The previous one is still cleared |

Most render hooks hand over an `HTMLElement`. The deprecated
`renderChatMessage` hands over jQuery, and `inject` takes the node out of
either, so the same code works on both.

### What this is not

It does not patch anything. Adding to an application that offers no seam at
all means wrapping a method somebody else wrote, which is a different problem
with a different answer:

```js
// Requires libWrapper, declared under relationships.recommends.
Hooks.once('setup', () => {
  if (!game.modules.get('lib-wrapper')?.active) return;
  const target = 'foundry.applications.sidebar.tabs.ChatLog.prototype._getEntryContextOptions';
  libWrapper.register('my-module', target, function (wrapped, ...args) {
    const options = wrapped(...args);
    options.push({ label: 'MY_MODULE.copy', icon: 'fa-solid fa-copy', onClick: (event, row) => copy(row) });
    return options;
  }, 'WRAPPER');
});
```

Use `WRAPPER` and call `wrapped`, so other modules patching the same method
still run. A wrapper that throws breaks the application for the whole world. Guard for
the library being absent and keep the body short. VTTForge does not wrap this: a shim that hides whether libWrapper is
installed would decide for you what happens when it is not.
