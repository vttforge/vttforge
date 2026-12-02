/**
 * Loads scripts/main.mjs against a mocked Foundry, runs `init` and `ready` as
 * Foundry does, and checks what `registerSystem({...})` left behind.
 *
 * @vttforge/core keeps one registration per package id, as Foundry loads one
 * copy of a system. So the file boots once and the tests read the result.
 */
import { afterAll, beforeAll, describe, expect, it, mock } from 'bun:test';
import { createMockActor, withMockFoundry } from '@vttforge/testing/vitest';

const hero = createMockActor({ type: 'character', system: { bio: 'Born at sea.' } });
const createJournal = mock(async () => {});
let foundry;

beforeAll(async () => {
  foundry = withMockFoundry({ actors: [hero] });
  CONFIG.JournalEntry = { documentClass: { create: createJournal } };
  await import('../scripts/main.mjs');
  foundry.callHook('init');
  await Promise.all(foundry.callHook('ready'));
});

afterAll(() => foundry.restore());

describe('vttforge-example boot', () => {
  it('files one data model per type', () => {
    expect(Object.keys(CONFIG.Actor.dataModels)).toEqual(['character']);
    expect(Object.keys(CONFIG.Item.dataModels)).toEqual(['gear']);
  });

  it('registers its settings', () => {
    expect(foundry.settings.map(({ namespace, key }) => `${namespace}.${key}`)).toEqual(
      expect.arrayContaining(['vttforge-example.showTutorial', 'vttforge-example.schemaVersion']),
    );
  });

  it('registers each sheet for its type, under a key that a rebuild cannot move', () => {
    // Foundry saves this key on every document using the sheet, and a minifier
    // renames classes between builds.
    expect(
      foundry.sheets.map(({ key, options }) => [key, options.types, options.makeDefault]),
    ).toEqual([
      ['vttforge-example.character', ['character'], true],
      ['vttforge-example.gear', ['gear'], true],
    ]);
  });

  it('registers the keyword enricher and writes the glossary once', () => {
    expect(foundry.enrichers.map((enricher) => enricher.id)).toEqual(['vttforge-example.keyword']);
    expect(createJournal).toHaveBeenCalledTimes(1);
  });

  it('sets the initiative formula', () => {
    expect(CONFIG.Combat.initiative).toEqual({
      formula: '1d20 + @abilities.dex.mod',
      decimals: 2,
    });
  });

  it('migrates the world on ready', () => {
    expect(foundry.getSetting('vttforge-example', 'schemaVersion')).toBe('0.1.0');
    expect(hero.system).toEqual({ biography: 'Born at sea.' });
  });
});
