import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';
import { fields } from '../data/fields.js';
import { type PayloadSchema, payloadParser } from '../payload.js';
import { _resetRegisteredSocketsForTests, registerSocket } from '../sockets.js';

/**
 * Fields with the behaviour of Foundry's this code leans on: `validate` hands
 * back the failure, `clean` converts and drops undeclared keys. The end-to-end
 * run checks the same claims against the real ones.
 */
class FakeNumber {
  constructor(readonly options: { initial?: number; max?: number } = {}) {}
  getInitialValue() {
    return this.options.initial;
  }
  clean(value: unknown) {
    return Math.min(Number(value), this.options.max ?? Number.POSITIVE_INFINITY);
  }
  validate(value: unknown) {
    if (typeof value !== 'number') return { message: 'must be a number' };
    if (value > (this.options.max ?? Number.POSITIVE_INFINITY)) return { message: 'too high' };
    return undefined;
  }
  initialize(value: unknown) {
    return value;
  }
}

class FakeSchema {
  constructor(readonly fields: Record<string, FakeNumber>) {}
  getInitialValue() {
    return {};
  }
  clean(value: Record<string, unknown>) {
    for (const key of Object.keys(value)) if (!(key in this.fields)) delete value[key];
    for (const [key, field] of Object.entries(this.fields)) value[key] = field.clean(value[key]);
    return value;
  }
  validate(value: Record<string, unknown>) {
    const failures: Record<string, { message: string }> = {};
    for (const [key, field] of Object.entries(this.fields)) {
      const failure = field.validate(value[key]);
      if (failure) failures[key] = failure;
    }
    // The outer message names Foundry's check. The fields carry the reasons.
    return Object.keys(failures).length > 0 ? { message: 'Schema', fields: failures } : undefined;
  }
  initialize(value: unknown) {
    return value;
  }
}

beforeEach(() => {
  (globalThis as Record<string, unknown>).foundry = {
    data: { fields: { NumberField: FakeNumber, SchemaField: FakeSchema } },
  };
});

afterEach(() => {
  for (const key of ['foundry', 'game', 'CONFIG'])
    delete (globalThis as Record<string, unknown>)[key];
  _resetRegisteredSocketsForTests();
});

const damage = () => {
  const f = fields();
  return {
    amount: new f.NumberField({ required: true, nullable: false, max: 100 }),
    times: new f.NumberField({ required: true, nullable: false, initial: 1 }),
  };
};

describe('payloadParser', () => {
  it('returns the declared keys, fills an initial, and drops the rest', () => {
    const sent = { amount: 5, isGM: true };
    expect(payloadParser('damage', damage)(sent)).toEqual({ amount: 5, times: 1 });
    // The sender's own object is not written to.
    expect(sent).toEqual({ amount: 5, isGM: true });
  });

  it('refuses what it would have to convert, clamp or guess', () => {
    const parse = payloadParser('damage', damage);
    expect(() => parse({ amount: '5', times: '2' })).toThrow(
      /VTTF-0018[\s\S]*"damage"[\s\S]*amount: must be a number; times: must be a number/,
    );
    expect(() => parse({ amount: 101 })).toThrow(/VTTF-0018/);
    expect(() => parse({})).toThrow(/VTTF-0018/);
    expect(() => parse(undefined)).toThrow(/VTTF-0018/);
    expect(() => parse('5')).toThrow(/takes an object/);
    expect(() => parse([5])).toThrow(/takes an object/);
  });

  it('refuses a key Foundry would act on, at any depth', () => {
    const parse = payloadParser('damage', damage);
    expect(() => parse({ amount: 5, 'times.value': 1 })).toThrow(/VTTF-0018[\s\S]*times\.value/);
    expect(() => parse({ amount: 5, '-=times': null })).toThrow(/VTTF-0018/);
    expect(() => parse({ amount: 5, extra: [{ '==times': 1 }] })).toThrow(/VTTF-0018/);
    expect(() => parse({ amount: 5, extra: { __$OPERATOR$__: 'ForcedDeletion' } })).toThrow(
      /VTTF-0018/,
    );
  });

  it('fills the initial of a key missing inside a nested object', () => {
    const parse = payloadParser('damage', (() => ({
      roll: new FakeSchema(damage() as never),
    })) as unknown as PayloadSchema);
    expect<unknown>(parse({ roll: { amount: 5 } })).toEqual({ roll: { amount: 5, times: 1 } });
  });

  it('checks again after cleaning, which empties a string of spaces', () => {
    class FakeText extends FakeNumber {
      override clean(value: unknown) {
        return (String(value).trim() || undefined) as never;
      }
      override validate(value: unknown) {
        return typeof value === 'string' ? undefined : { message: 'may not be undefined' };
      }
    }
    const parse = payloadParser('rename', (() => ({
      name: new FakeText(),
    })) as unknown as PayloadSchema);
    expect<unknown>(parse({ name: ' Rope ' })).toEqual({ name: 'Rope' });
    expect(() => parse({ name: '   ' })).toThrow(/VTTF-0018[\s\S]*name: may not be undefined/);
  });

  it('builds the schema once, on the first payload', () => {
    const schema = vi.fn(damage);
    const parse = payloadParser('damage', schema);
    expect(schema).not.toHaveBeenCalled();
    parse({ amount: 1 });
    parse({ amount: 2 });
    expect(schema).toHaveBeenCalledTimes(1);
  });
});

describe('registerSocket with an input schema', () => {
  let listener: (message: unknown, senderId?: unknown) => void;

  function world(isGM: boolean) {
    const gm = { id: 'gm', name: 'Gamemaster', isGM: true, active: true };
    const player = { id: 'p1', name: 'Player', isGM: false, active: true };
    const users = [gm, player];
    (globalThis as Record<string, unknown>).CONFIG = { queries: {} };
    (globalThis as Record<string, unknown>).game = {
      user: { isGM },
      userId: isGM ? 'gm' : 'p1',
      users: {
        get: (id: string) => users.find((user) => user.id === id),
        find: (fn: (user: typeof gm) => boolean) => users.find(fn),
      },
      modules: { get: () => ({ socket: true }) },
      socket: {
        emit: vi.fn(),
        on: (_channel: string, fn: typeof listener) => {
          listener = fn;
        },
      },
    };
    return { gm, player };
  }

  it('types the payload from the schema and keeps a bad one away from the handler', async () => {
    const { player } = world(true);
    const seen: number[] = [];
    const socket = registerSocket({
      id: 'my-module',
      kind: 'module',
      requests: {
        damage: {
          input: damage,
          // `amount` and `times` are numbers here with no annotation.
          run: ({ amount, times }, { user }) => {
            seen.push(amount * times);
            return user?.name;
          },
        },
      },
    });
    const query = (globalThis as unknown as { CONFIG: { queries: Record<string, unknown> } }).CONFIG
      .queries['my-module.damage'] as (data: unknown, context: unknown) => unknown;
    expect(query({ amount: 5 }, { user: player })).toBe('Player');
    expect(() => query({ amount: '5' }, { user: player })).toThrow(/VTTF-0018/);
    // The Gamemaster's own call takes the same check, with no round trip.
    await expect(socket.askGm('damage', { amount: 500 })).rejects.toThrow(/VTTF-0018/);
    expect(await socket.askGm<string>('damage', { amount: 7, times: 2 })).toBe('Gamemaster');
    expect(seen).toEqual([5, 14]);
  });

  it('drops a message that does not match, with a warning on this client', async () => {
    world(false);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const run = vi.fn();
    registerSocket({
      id: 'my-module',
      kind: 'module',
      messages: { damage: { input: damage, run } },
    });
    listener({ name: 'damage', payload: { amount: 'lots' } }, 'gm');
    listener({ name: 'damage', payload: { amount: 3 } }, 'gm');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(run).toHaveBeenCalledTimes(1);
    expect(run.mock.calls[0]?.[0]).toEqual({ amount: 3, times: 1 });
    expect(String(warn.mock.calls[0]?.[0])).toMatch(
      /module\.my-module[\s\S]*Gamemaster[\s\S]*VTTF-0018/,
    );
    warn.mockRestore();
  });

  it('leaves a handler without one as it was, annotated by hand', () => {
    const { player } = world(true);
    registerSocket({
      id: 'my-module',
      kind: 'module',
      requests: {
        bare: ({ a }: { a: number }) => a,
        object: { run: ({ b }: { b: string }, context) => `${b} ${context.user?.name}` },
      },
    });
    const queries = (
      globalThis as unknown as { CONFIG: { queries: Record<string, (...a: unknown[]) => unknown> } }
    ).CONFIG.queries;
    expect(queries['my-module.bare']?.({ a: 'anything' }, { user: player })).toBe('anything');
    expect(queries['my-module.object']?.({ b: 'x' }, { user: player })).toBe('x Player');
  });
});
