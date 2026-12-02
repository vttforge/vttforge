import { afterEach, describe, expect, it } from 'bun:test';
import { createMockActor, createMockConfig } from '../vitest/mock-foundry.js';
import { type MockFoundry, withMockFoundry } from '../vitest/with-mock-foundry.js';

let mock: MockFoundry | undefined;

afterEach(() => {
  mock?.restore();
  mock = undefined;
});

// Typed loosely on purpose: these tests probe members the shipped types do not name.
const scope = globalThis as Record<string, unknown>;
const utils = () => foundry.utils as unknown as Record<string, (...args: unknown[]) => unknown>;

describe('hooks', () => {
  it('runs a once listener once', () => {
    mock = withMockFoundry();
    let runs = 0;
    Hooks.once('ping', () => {
      runs += 1;
    });
    mock.callHook('ping');
    mock.callHook('ping');
    Hooks.callAll('ping');
    expect(runs).toBe(1);
  });

  it('removes a listener by id and by function', () => {
    mock = withMockFoundry();
    const calls: string[] = [];
    const first = Hooks.on('ping', () => {
      calls.push('first');
    });
    const second = () => {
      calls.push('second');
    };
    Hooks.on('ping', second);
    Hooks.on('ping', () => {
      calls.push('third');
    });
    Hooks.off('ping', first);
    Hooks.off('ping', second);
    mock.callHook('ping');
    expect(calls).toEqual(['third']);
  });

  it('keeps the record of a listener that was removed', () => {
    mock = withMockFoundry();
    const id = Hooks.on('ping', () => {});
    Hooks.off('ping', id);
    expect(mock.hooks).toHaveLength(1);
  });

  it('stops Hooks.call at the first false and returns false', () => {
    mock = withMockFoundry();
    const calls: string[] = [];
    Hooks.on('gate', () => {
      calls.push('a');
      return false;
    });
    Hooks.on('gate', () => {
      calls.push('b');
    });
    expect(Hooks.call('gate')).toBe(false);
    expect(calls).toEqual(['a']);
  });

  it('runs every listener for Hooks.callAll, whatever they return', () => {
    mock = withMockFoundry();
    const calls: string[] = [];
    Hooks.on('all', () => {
      calls.push('a');
      return false;
    });
    Hooks.on('all', () => {
      calls.push('b');
    });
    Hooks.callAll('all');
    expect(calls).toEqual(['a', 'b']);
  });

  it('keeps a later once listener when Hooks.call stops before it', () => {
    mock = withMockFoundry();
    let ran = false;
    Hooks.on('gate', () => false);
    Hooks.once('gate', () => {
      ran = true;
    });
    Hooks.call('gate');
    expect(ran).toBe(false);
    expect(mock.hooks).toHaveLength(2);
  });
});

describe('creating documents', () => {
  const classOf = (config: ReturnType<typeof createMockConfig>, kind: 'Item' | 'Actor') =>
    config[kind].documentClass as unknown as {
      create(
        data: Record<string, unknown>,
        operation?: { keepId?: boolean },
      ): Promise<{ id: string }>;
      createDocuments(
        data: Record<string, unknown>[],
        operation?: { keepId?: boolean },
      ): Promise<{ id: string }[]>;
    };

  it('keeps the _id when asked to, and makes a new one otherwise', async () => {
    const Item = classOf(createMockConfig(), 'Item');
    expect((await Item.create({ id: 'zzz' } as never, { keepId: true })).id).not.toBe('zzz');
    const kept = await Item.create({ _id: 'abc', name: 'A' }, { keepId: true });
    const fresh = await Item.create({ _id: 'def', name: 'B' });
    expect(kept.id).toBe('abc');
    expect(fresh.id).not.toBe('def');
  });

  it('refuses a repeated _id with keepId', async () => {
    const Item = classOf(createMockConfig(), 'Item');
    await Item.create({ _id: 'abc' }, { keepId: true });
    await expect(Item.create({ _id: 'abc' }, { keepId: true })).rejects.toThrow(
      'The _id [abc] already exists within the Item collection',
    );
  });

  it('refuses a repeat inside one createDocuments call', async () => {
    const Item = classOf(createMockConfig(), 'Item');
    await expect(
      Item.createDocuments([{ _id: 'abc' }, { _id: 'abc' }], { keepId: true }),
    ).rejects.toThrow('duplicated within the Item creation request');
  });

  it('creates nothing when one entry of the batch is refused', async () => {
    const Item = classOf(createMockConfig(), 'Item');
    await expect(
      Item.createDocuments([{ _id: 'abc' }, { _id: 'abc' }], { keepId: true }),
    ).rejects.toThrow();
    const again = await Item.create({ _id: 'abc' }, { keepId: true });
    expect(again.id).toBe('abc');
  });

  it('counts ids already in the world as taken', async () => {
    const mock = withMockFoundry({ items: [{ id: 'abc', name: 'Seed' }] });
    try {
      const Item = classOf(createMockConfig(), 'Item');
      await expect(Item.create({ _id: 'abc' }, { keepId: true })).rejects.toThrow(
        'already exists within the Item collection',
      );
    } finally {
      mock.restore();
    }
  });

  it('allows the same _id in another document class and in a new environment', async () => {
    const config = createMockConfig();
    await classOf(config, 'Item').create({ _id: 'abc' }, { keepId: true });
    const actor = await classOf(config, 'Actor').create({ _id: 'abc' }, { keepId: true });
    expect(actor.id).toBe('abc');
    const again = await classOf(createMockConfig(), 'Item').create(
      { _id: 'abc' },
      { keepId: true },
    );
    expect(again.id).toBe('abc');
  });
});

describe('data operators', () => {
  it('installs the classes and the globals', () => {
    mock = withMockFoundry();
    const { ForcedDeletion, ForcedReplacement } = (
      foundry.data as unknown as {
        operators: {
          ForcedDeletion: new () => object;
          ForcedReplacement: { create(v: unknown): object };
        };
      }
    ).operators;
    expect(scope._del).toBeInstanceOf(ForcedDeletion);
    expect(scope._replace).toBeInstanceOf(Function);
    expect((scope._replace as (v: unknown) => object)([1])).toBeInstanceOf(ForcedReplacement);
    expect(ForcedReplacement.create(1)).toBeInstanceOf(ForcedReplacement);
  });

  it('removes the globals again on restore', () => {
    const active = withMockFoundry();
    active.restore();
    expect(scope._del).toBeUndefined();
    expect(scope._replace).toBeUndefined();
  });

  it('applies them in a document update', async () => {
    mock = withMockFoundry();
    const actor = createMockActor({
      system: { old: 1, keep: 2, tags: ['a'], nest: { a: 1, b: 2 } },
    });
    await actor.update({
      'system.old': scope._del,
      'system.tags': (scope._replace as (v: unknown) => unknown)(['b', 'c']),
      'system.nest': (scope._replace as (v: unknown) => unknown)({ z: 9 }),
    });
    expect(actor.system).toEqual({ keep: 2, tags: ['b', 'c'], nest: { z: 9 } });
  });
});

describe('foundry.utils.mergeObject', () => {
  const merge = (...args: unknown[]) => utils().mergeObject?.(...args) as Record<string, unknown>;

  it('merges deeply and in place by default', () => {
    mock = withMockFoundry();
    const original: Record<string, unknown> = { a: { x: 1, y: 2 }, list: [1, 2] };
    const result = merge(original, { a: { y: 3, z: 4 }, list: [9] });
    expect(result).toBe(original);
    expect(original).toEqual({ a: { x: 1, y: 3, z: 4 }, list: [9] });
  });

  it('leaves the original alone with inplace: false', () => {
    mock = withMockFoundry();
    const original = { a: { x: 1 } };
    const result = merge(original, { a: { y: 2 } }, { inplace: false });
    expect(result).toEqual({ a: { x: 1, y: 2 } });
    expect(original).toEqual({ a: { x: 1 } });
  });

  it('expands dotted keys', () => {
    mock = withMockFoundry();
    expect(merge({ a: { x: 1 } }, { 'a.y': 2 })).toEqual({ a: { x: 1, y: 2 } });
  });

  it('skips new top-level keys with insertKeys: false', () => {
    mock = withMockFoundry();
    expect(merge({ a: { x: 1 } }, { b: 1, a: { y: 2 } }, { insertKeys: false })).toEqual({
      a: { x: 1, y: 2 },
    });
  });

  it('skips new nested keys with insertValues: false', () => {
    mock = withMockFoundry();
    expect(merge({ a: { x: 1 } }, { b: 1, a: { x: 5, y: 2 } }, { insertValues: false })).toEqual({
      a: { x: 5 },
      b: 1,
    });
  });

  it('keeps existing values with overwrite: false', () => {
    mock = withMockFoundry();
    expect(
      merge({ a: 1, n: { x: 1 } }, { a: 2, b: 3, n: { x: 2, y: 3 } }, { overwrite: false }),
    ).toEqual({
      a: 1,
      b: 3,
      n: { x: 1, y: 3 },
    });
  });

  it('replaces objects whole with recursive: false', () => {
    mock = withMockFoundry();
    expect(merge({ a: { x: 1, y: 2 } }, { a: { z: 3 } }, { recursive: false })).toEqual({
      a: { z: 3 },
    });
  });

  it('throws on a type change with enforceTypes', () => {
    mock = withMockFoundry();
    expect(() => merge({ a: 1 }, { a: 'one' }, { enforceTypes: true })).toThrow();
    expect(merge({ a: 1 }, { a: 2 }, { enforceTypes: true })).toEqual({ a: 2 });
  });

  it('applies operators only when asked', () => {
    mock = withMockFoundry();
    expect(merge({ a: 1, b: 2 }, { a: scope._del }, { applyOperators: true })).toEqual({ b: 2 });
    const copied = merge({ a: 1 }, { a: scope._del });
    expect(copied.a).toBe(scope._del);
  });
});

describe('game.users', () => {
  it('holds the current user alone by default', () => {
    mock = withMockFoundry();
    expect(game.users.size).toBe(1);
    expect((game.users as unknown as { activeGM: { id: string } }).activeGM.id).toBe(
      String(game.user?.id),
    );
  });

  it('hands out the current user itself, so an identity check works', () => {
    mock = withMockFoundry({ users: [{ id: 'user000000000001', isGM: true }, { id: 'p1' }] });
    const users = game.users as unknown as { activeGM: unknown; get(id: string): unknown };
    expect(users.activeGM).toBe(game.user);
    expect(users.get('user000000000001')).toBe(game.user);
    expect(users.get('p1')).not.toBe(game.user);
  });

  it('names the active GM, and null when there is none', () => {
    mock = withMockFoundry({
      user: { id: 'p1', isGM: false },
      users: [
        { id: 'gm1', isGM: true, active: false },
        { id: 'gm2', isGM: true },
        { id: 'p1', isGM: false },
      ],
    });
    const users = game.users as unknown as {
      activeGM: { id: string } | null;
      get(id: string): { id: string } | undefined;
      find(fn: (u: { isGM: boolean }) => boolean): { id: string } | undefined;
      filter(fn: (u: { isGM: boolean }) => boolean): unknown[];
    };
    expect(users.activeGM?.id).toBe('gm2');
    expect(users.get('p1')?.id).toBe('p1');
    expect(users.find((u) => u.isGM)?.id).toBe('gm1');
    expect(users.filter((u) => u.isGM)).toHaveLength(2);
    expect([...(game.users as unknown as Iterable<{ id: string }>)].map((u) => u.id)).toEqual([
      'gm1',
      'gm2',
      'p1',
    ]);

    mock.restore();
    mock = withMockFoundry({ user: { id: 'p1', isGM: false }, users: [{ id: 'p1', isGM: false }] });
    expect((game.users as unknown as { activeGM: unknown }).activeGM).toBeNull();
  });
});

describe('game.users, roles and the current user', () => {
  type Users = {
    activeGM: { id: string } | null;
    get(id: string): Record<string, unknown> | undefined;
    size: number;
  };
  const users = () => game.users as unknown as Users;

  it('picks the highest role, then the lowest id', () => {
    mock = withMockFoundry({
      user: { id: 'p1', isGM: false },
      users: [
        { id: 'z', isGM: true },
        { id: 'b', isGM: true, role: 3 },
        { id: 'a', isGM: true, role: 3 },
      ],
    });
    expect(users().activeGM?.id).toBe('z');
    mock.restore();
    mock = withMockFoundry({
      user: { id: 'p1', isGM: false },
      users: [
        { id: 'b', isGM: true },
        { id: 'a', isGM: true },
      ],
    });
    expect(users().activeGM?.id).toBe('a');
  });

  it('gives a GM role 4 and a player role 1', () => {
    mock = withMockFoundry({ users: [{ id: 'p1' }] });
    expect(users().get('p1')?.role).toBe(1);
    expect((game.user as unknown as { role: number }).role).toBe(4);
  });

  it('adds the current user when the list leaves it out', () => {
    mock = withMockFoundry({ user: { id: 'p1', isGM: false }, users: [{ id: 'gm1', isGM: true }] });
    expect(users().size).toBe(2);
    expect(users().get('p1') as unknown).toBe(game.user);
  });

  it('merges the list entry into game.user, and the user option wins', () => {
    mock = withMockFoundry({ users: [{ id: 'user000000000001', isGM: false, name: 'Ann' }] });
    expect(game.user?.isGM).toBe(false);
    expect(game.user?.name).toBe('Ann');
    mock.restore();
    mock = withMockFoundry({
      user: { id: 'p1', isGM: false },
      users: [{ id: 'p1', isGM: true }],
    });
    expect(game.user?.isGM).toBe(false);
  });
});

describe('CONFIG.queries', () => {
  it('is an object a package can register on', () => {
    mock = withMockFoundry();
    const queries = (CONFIG as unknown as { queries: Record<string, unknown> }).queries;
    queries['my-module.ping'] = () => ({ ok: true });
    expect(Object.keys(queries)).toEqual(['my-module.ping']);
  });
});

describe('settings', () => {
  it('refuses a world setting write from a player', async () => {
    mock = withMockFoundry({ user: { isGM: false } });
    game.settings.register('my-module', 'mode', { scope: 'world', type: String, default: 'a' });
    game.settings.register('my-module', 'zoom', { scope: 'client', type: Number, default: 1 });
    await expect(game.settings.set('my-module', 'mode', 'b')).rejects.toThrow();
    expect(game.settings.get('my-module', 'mode')).toBe('a');
    await game.settings.set('my-module', 'zoom', 2);
    expect(game.settings.get('my-module', 'zoom')).toBe(2);
  });

  it('lets a GM write a world setting', async () => {
    mock = withMockFoundry();
    game.settings.register('my-module', 'mode', { scope: 'world', type: String, default: 'a' });
    await game.settings.set('my-module', 'mode', 'b');
    expect(game.settings.get('my-module', 'mode')).toBe('b');
  });

  it('runs onChange with the new value after a set', async () => {
    mock = withMockFoundry();
    const seen: unknown[] = [];
    game.settings.register('my-module', 'mode', {
      scope: 'world',
      type: String,
      default: 'a',
      onChange: (value: unknown) => {
        seen.push([value, game.settings.get('my-module', 'mode')]);
      },
    });
    await game.settings.set('my-module', 'mode', 'b');
    expect(seen).toEqual([['b', 'b']]);
  });
});

describe('settings, the rest of what Foundry does', () => {
  it('runs onChange only when the value changed', async () => {
    mock = withMockFoundry();
    let runs = 0;
    game.settings.register('my-module', 'mode', {
      scope: 'world',
      type: String,
      default: 'a',
      onChange: () => {
        runs += 1;
      },
    });
    // The first write stores the setting, even when it repeats the default.
    await game.settings.set('my-module', 'mode', 'a');
    expect(runs).toBe(1);
    await game.settings.set('my-module', 'mode', 'a');
    expect(runs).toBe(1);
    await game.settings.set('my-module', 'mode', 'b');
    await game.settings.set('my-module', 'mode', 'b');
    expect(runs).toBe(2);
    await game.settings.set('my-module', 'mode', { x: [1] });
    await game.settings.set('my-module', 'mode', { x: [1] });
    expect(runs).toBe(3);
    // Read, changed in place and written back: the same object, a new value.
    const stored = game.settings.get('my-module', 'mode') as { x: number[] };
    stored.x.push(2);
    await game.settings.set('my-module', 'mode', stored);
    expect(runs).toBe(4);
  });

  it('passes the value, the options and, for a world setting, the user id', async () => {
    mock = withMockFoundry();
    const calls: unknown[][] = [];
    const onChange = (...args: unknown[]) => {
      calls.push(args);
    };
    game.settings.register('my-module', 'w', {
      scope: 'world',
      type: String,
      default: 'a',
      onChange,
    });
    game.settings.register('my-module', 'c', {
      scope: 'client',
      type: String,
      default: 'a',
      onChange,
    });
    const set = game.settings.set as unknown as (...args: unknown[]) => Promise<unknown>;
    await set('my-module', 'w', 'b', { render: false });
    await set('my-module', 'c', 'b', { render: false });
    expect(calls).toEqual([
      ['b', { render: false }, game.user?.id],
      ['b', { render: false }],
    ]);
  });

  it('throws for a setting that was never registered', async () => {
    mock = withMockFoundry();
    await expect(game.settings.set('my-module', 'nope', 1)).rejects.toThrow(
      '"my-module.nope" is not a registered game setting',
    );
  });
});

describe('Hooks.call and Hooks.callAll with a failing listener', () => {
  it('logs the error and runs the next listener', () => {
    mock = withMockFoundry();
    const logged: unknown[] = [];
    const original = console.error;
    console.error = (...args: unknown[]) => {
      logged.push(args);
    };
    try {
      const calls: string[] = [];
      Hooks.on('boom', () => {
        throw new Error('bad');
      });
      Hooks.on('boom', () => {
        calls.push('next');
      });
      expect(Hooks.call('boom')).toBe(true);
      Hooks.callAll('boom');
      expect(calls).toEqual(['next', 'next']);
      expect(logged).toHaveLength(2);
    } finally {
      console.error = original;
    }
  });

  it('lets callHook throw, so a test sees the failure', () => {
    mock = withMockFoundry();
    Hooks.on('boom', () => {
      throw new Error('bad');
    });
    expect(() => mock?.callHook('boom')).toThrow('bad');
  });
});

describe('restore with globals already set', () => {
  it('puts back an existing _del and _replace', () => {
    scope._del = 'mine';
    scope._replace = 'mine too';
    try {
      withMockFoundry().restore();
      expect(scope._del).toBe('mine');
      expect(scope._replace).toBe('mine too');
    } finally {
      delete scope._del;
      delete scope._replace;
    }
  });
});

describe('mergeObject and null-prototype objects', () => {
  it('merges into an object that has no prototype', () => {
    mock = withMockFoundry();
    const bare = Object.assign(Object.create(null), { a: 1 });
    const original = { bare };
    (utils().mergeObject as (...args: unknown[]) => unknown)(original, { bare: { b: 2 } });
    expect({ ...original.bare }).toEqual({ a: 1, b: 2 });
  });
});

describe('createMockConfig', () => {
  it('fills the members Foundry ships with content', () => {
    const config = createMockConfig() as unknown as {
      ActiveEffect: { phases: unknown };
      TextEditor: { inserts: unknown };
      ChatMessage: { modes: Record<string, { label: string; icon: string }> };
    };
    expect(Array.isArray(config.ActiveEffect.phases)).toBe(false);
    expect(config.ActiveEffect.phases).toEqual({});
    expect(config.TextEditor.inserts).toEqual([]);
    expect(Object.keys(config.ChatMessage.modes)).toEqual(['public', 'gm', 'blind', 'self', 'ic']);
    expect(config.ChatMessage.modes.ic).toEqual({
      label: 'CHAT.MODES.ic',
      icon: 'fa-solid fa-hat-wizard',
    });
    for (const mode of Object.values(config.ChatMessage.modes)) {
      expect(mode.label).toBeTruthy();
      expect(mode.icon).toBeTruthy();
    }
  });
});
