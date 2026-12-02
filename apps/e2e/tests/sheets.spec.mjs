/**
 * What a user does to a sheet with the mouse.
 *
 * Every drag here is a real event on the rendered sheet, because the parts that
 * break are the ones between the browser, Foundry's listeners and ours: which
 * format the drag carries, and how many listeners one drop reaches.
 */
import { expect, test } from '@playwright/test';
import { joinAs } from '../scripts/join.mjs';

test.use({ viewport: { width: 1600, height: 1000 } });

const consoleErrors = [];

test.beforeEach(async ({ page }) => {
  consoleErrors.length = 0;
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });
  page.on('pageerror', (error) => consoleErrors.push(String(error)));
  await joinAs(page, 'Gamemaster');
  await page.evaluate(() => {
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    globalThis.vttforgeE2e = {
      wait,
      async open(actor) {
        await actor.sheet.render({ force: true });
        await wait(500);
        return actor.sheet.element;
      },
      // Waits for the item to arrive, then long enough to see a second one.
      async drop(actor, target, dataTransfer) {
        const before = actor.items.size;
        const init = { bubbles: true, cancelable: true, dataTransfer };
        target.dispatchEvent(new DragEvent('drop', init));
        for (let i = 0; i < 100 && actor.items.size === before; i += 1) await wait(100);
        await wait(1000);
      },
    };
  });
});

test('a drop on the sheet body adds the item once, also the second time', async ({ page }) => {
  const result = await page.evaluate(async () => {
    const { open, drop } = globalThis.vttforgeE2e;
    const actor = await Actor.implementation.create({ name: 'Drop target', type: 'character' });
    const item = await Item.implementation.create({ name: 'Rope', type: 'gear' });
    const counts = [];
    for (let i = 0; i < 2; i += 1) {
      const element = await open(actor);
      const dataTransfer = new DataTransfer();
      dataTransfer.setData('text/plain', JSON.stringify(item.toDragData()));
      await drop(actor, element.querySelector('.sh-body'), dataTransfer);
      counts.push(actor.items.size);
    }
    await item.delete();
    await actor.delete();
    return counts;
  });

  expect(result).toEqual([1, 2]);
  expect(consoleErrors).toEqual([]);
});

test('an item dragged off one sheet lands on another', async ({ page }) => {
  const result = await page.evaluate(async () => {
    const { open, drop } = globalThis.vttforgeE2e;
    const from = await Actor.implementation.create({ name: 'From', type: 'character' });
    const to = await Actor.implementation.create({ name: 'To', type: 'character' });
    await from.createEmbeddedDocuments('Item', [{ name: 'Lantern', type: 'gear' }]);
    const row = (await open(from)).querySelector('[data-item-id]');
    const dataTransfer = new DataTransfer();
    row.dispatchEvent(
      new DragEvent('dragstart', { bubbles: true, cancelable: true, dataTransfer }),
    );
    await drop(to, (await open(to)).querySelector('.sh-body'), dataTransfer);
    const names = { from: from.items.map((i) => i.name), to: to.items.map((i) => i.name) };
    await from.delete();
    await to.delete();
    return names;
  });

  expect(result).toEqual({ from: ['Lantern'], to: ['Lantern'] });
  expect(consoleErrors).toEqual([]);
});

test('the header menu offers the mode toggle once', async ({ page }) => {
  const toggles = await page.evaluate(async () => {
    const actor = await Actor.implementation.create({ name: 'Modes', type: 'character' });
    await globalThis.vttforgeE2e.open(actor);
    const actions = [...actor.sheet._getHeaderControls()].map((control) => control.action);
    await actor.delete();
    return actions.filter((action) => action === 'vttforgeToggleMode').length;
  });

  expect(toggles).toBe(1);
});
