/**
 * A Foundry runtime, faked well enough to import a package and construct
 * its classes.
 *
 * Every `@vttforge/core` test built this by hand before this existed, and no
 * two built it quite the same way. That is the problem: the globals a package
 * needs are not obvious, they are not documented anywhere, and you discover
 * them one `ReferenceError` at a time.
 *
 * What this covers is the boundary the SDK actually sits on: everything up
 * to the moment a window renders. `_renderHTML` and beyond needs a real
 * browser and a real Foundry; that is what the Quench half is for.
 */

import type { DocumentConfig, FoundryConfig } from '@vttforge/types';
import { mergeObject } from './merge-object.js';

/** A Foundry document, as much of one as a unit test needs. */
export interface MockDocument {
  id: string;
  name: string;
  type: string;
  // biome-ignore lint/suspicious/noExplicitAny: a document's system data is whatever its schema says
  system: Record<string, any>;
  flags: Record<string, Record<string, unknown>>;
  getFlag(scope: string, key: string): unknown;
  setFlag(scope: string, key: string, value: unknown): Promise<MockDocument>;
  unsetFlag(scope: string, key: string): Promise<MockDocument>;
  update(delta: Record<string, unknown>): Promise<MockDocument>;
  /** Every update this document received, in order. */
  readonly updates: ReadonlyArray<Record<string, unknown>>;
}

export interface MockDocumentOptions {
  id?: string;
  /** Foundry's own key. `create` and `createDocuments` read it only with `keepId`. */
  _id?: string;
  name?: string;
  type?: string;
  // biome-ignore lint/suspicious/noExplicitAny: mirrors MockDocument.system
  system?: Record<string, any>;
  flags?: Record<string, Record<string, unknown>>;
}

/** The second argument of `create` and `createDocuments`. */
interface CreateOperation {
  keepId?: boolean;
}

let nextId = 0;

function createMockDocument(kind: string, options: MockDocumentOptions = {}): MockDocument {
  nextId += 1;
  const updates: Record<string, unknown>[] = [];

  const doc: MockDocument = {
    id: options.id ?? `${kind}${String(nextId).padStart(12, '0')}`,
    name: options.name ?? `Test ${kind}`,
    type: options.type ?? 'base',
    system: options.system ?? {},
    flags: options.flags ?? {},
    updates,

    getFlag: (scope, key) => doc.flags[scope]?.[key],

    setFlag: async (scope, key, value) => {
      doc.flags[scope] ??= {};
      doc.flags[scope][key] = value;
      return doc;
    },

    unsetFlag: async (scope, key) => {
      delete doc.flags[scope]?.[key];
      return doc;
    },

    /**
     * Records the delta and merges it in.
     *
     * Merges, not replaces, which is what Foundry does and what a mock has
     * to match. Assigning `{system: {hp: {value: 4}}}` wholesale drops
     * `hp.max`, and a test written against that passes while the real thing
     * loses data.
     *
     * Dotted keys are expanded first, because that is how updates arrive.
     * `_del` and `_replace(value)` are applied, as in Foundry.
     */
    update: async (delta) => {
      updates.push(delta);
      mergeObject(doc, delta, { applyOperators: true });
      return doc;
    },
  };

  return doc;
}

/** An Actor for a test. Its `updates` record what the code under test wrote. */
export function createMockActor(options: MockDocumentOptions = {}): MockDocument {
  return createMockDocument('Actor', { type: 'character', ...options });
}

/** An Item for a test. */
export function createMockItem(options: MockDocumentOptions = {}): MockDocument {
  return createMockDocument('Item', { type: 'base', ...options });
}

/**
 * A complete `CONFIG` for a test.
 *
 * `FoundryConfig` names every document entry Foundry ships, because a live
 * Foundry has them all. A test that only cares about one entry still has to
 * hand over a whole object, so this builds the empty one and merges what the
 * test gives it.
 *
 * ```ts
 * globalThis.CONFIG = createMockConfig({
 *   Combat: { ...createMockConfig().Combat, initiative: { formula: '1d20' } },
 * });
 * ```
 */
export function createMockConfig(overrides: Partial<FoundryConfig> = {}): FoundryConfig {
  // One mock environment per call: the ids taken, per document class. A fresh
  // call starts empty, so one test never sees another's documents.
  const taken = new Map<string, Set<string>>();
  const worldCollection: Record<string, string> = { Actor: 'actors', Item: 'items' };

  // The whole request is checked before any id is registered, so a refused
  // call creates nothing, as in Foundry.
  const make = (
    kind: string,
    entries: readonly Record<string, unknown>[],
    operation: CreateOperation,
  ) => {
    const ids = taken.get(kind) ?? new Set<string>();
    taken.set(kind, ids);
    const worlds = (
      globalThis as unknown as { game?: Record<string, { has?(id: string): boolean }> }
    ).game;
    const world = worlds?.[worldCollection[kind] ?? ''];
    // Foundry reads `_id` only with `keepId`. Without it a new id is made.
    const wanted = entries.map((entry) =>
      operation.keepId ? ((entry._id ?? entry.id) as string | undefined) : undefined,
    );
    const seen = new Set<string>();
    for (const id of wanted) {
      if (id === undefined) continue;
      if (seen.has(id)) {
        throw new Error(`The _id [${id}] is duplicated within the ${kind} creation request`);
      }
      seen.add(id);
      if (ids.has(id) || world?.has?.(id)) {
        throw new Error(`The _id [${id}] already exists within the ${kind} collection`);
      }
    }
    return entries.map(({ _id, ...fields }, index) => {
      const document = createMockDocument(kind, {
        ...fields,
        id: wanted[index],
      } as MockDocumentOptions);
      ids.add(document.id);
      return document;
    });
  };

  const doc = (kind: string): DocumentConfig => ({
    // biome-ignore lint/complexity/noStaticOnlyClass: documentClass has to be a constructor, and the document writes live on the class
    documentClass: class MockDocumentClass {
      static async create(
        data: Record<string, unknown>,
        operation: CreateOperation = {},
      ): Promise<MockDocument> {
        return (make(kind, [data], operation) as [MockDocument])[0];
      }
      static async createDocuments(
        data: readonly Record<string, unknown>[],
        operation: CreateOperation = {},
      ): Promise<MockDocument[]> {
        return make(kind, data, operation);
      }
    },
    dataModels: {},
    sheetClasses: {},
  });
  const base: FoundryConfig = {
    Actor: doc('Actor'),
    Item: doc('Item'),
    ActiveEffect: {
      ...doc('ActiveEffect'),
      changeTypes: {},
      // `@vttforge/types` says `string[]`. Foundry keys phases by id.
      phases: {} as unknown as string[],
      expiryEvents: {},
      expiryAction: 'update',
    },
    Combat: { ...doc('Combat'), initiative: { formula: null } },
    Combatant: doc('Combatant'),
    ChatMessage: {
      ...doc('ChatMessage'),
      modes: {
        public: { label: 'CHAT.MODES.public', icon: 'fa-solid fa-globe' },
        gm: { label: 'CHAT.MODES.gm', icon: 'fa-solid fa-user-secret' },
        blind: { label: 'CHAT.MODES.blind', icon: 'fa-solid fa-eye-slash' },
        self: { label: 'CHAT.MODES.self', icon: 'fa-solid fa-user' },
        ic: { label: 'CHAT.MODES.ic', icon: 'fa-solid fa-hat-wizard' },
      },
    },
    JournalEntry: doc('JournalEntry'),
    JournalEntryPage: doc('JournalEntryPage'),
    Scene: doc('Scene'),
    Token: doc('Token'),
    Macro: doc('Macro'),
    Folder: doc('Folder'),
    RollTable: doc('RollTable'),
    Playlist: doc('Playlist'),
    Cards: doc('Cards'),
    User: doc('User'),
    Dice: {
      rolls: [],
      terms: {},
      functions: {},
      randomUniform: Math.random,
      parser: class MockParser {},
    },
    // `@vttforge/types` says `Record`. Foundry keeps an array.
    TextEditor: { enrichers: [], inserts: [] as unknown as Record<string, unknown> },
    statusEffects: {},
    specialStatusEffects: {},
    queries: {},
    Canvas: { layers: {} },
    debug: { hooks: false },
  };
  return { ...base, ...overrides };
}
