/**
 * Loads scripts/main.mjs against a mocked Foundry, runs `init` and `ready`, and checks that
 * `registerModule({...})` left the sub-type, the sheet and the enricher under
 * the keys Foundry looks them up by.
 *
 * @vttforge/core keeps one registration per package id, as Foundry loads one
 * copy of a module. So the file boots once and the tests read the result.
 */
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { withMockFoundry } from '@vttforge/testing/vitest';

const MODULE_ID = 'vttforge-example-module';
let foundry;

beforeAll(async () => {
  foundry = withMockFoundry();
  await import('../scripts/main.mjs');
  foundry.callHook('init');
  await Promise.all(foundry.callHook('ready'));
});

afterAll(() => foundry.restore());

describe('vttforge-example-module boot', () => {
  it('files the note sub-type under the module-prefixed key', () => {
    // A module's sub-types are namespaced; `note` alone would never appear.
    expect(Object.keys(CONFIG.Item.dataModels)).toEqual([`${MODULE_ID}.note`]);
  });

  it('registers the note sheet under a key a rebuild cannot move', () => {
    expect(foundry.sheets).toHaveLength(1);
    expect(foundry.sheets[0].key).toBe(`${MODULE_ID}.note`);
    expect(foundry.sheets[0].options).toMatchObject({
      types: [`${MODULE_ID}.note`],
      makeDefault: true,
    });
  });

  it('registers the enricher under the module namespace, with a global pattern', () => {
    const [enricher] = foundry.enrichers;
    expect(enricher.id).toBe(`${MODULE_ID}.note`);
    expect(enricher.pattern.global).toBe(true);
    expect(typeof enricher.onRender).toBe('function');
  });

  it('exposes the API on the module handle and registers the setting', () => {
    const { api } = game.modules.get(MODULE_ID);
    expect(api.noteType).toBe(`${MODULE_ID}.note`);
    expect(typeof api.createNote).toBe('function');
    expect(foundry.settings.map(({ namespace, key }) => `${namespace}.${key}`)).toContain(
      `${MODULE_ID}.showWelcome`,
    );
  });
});
