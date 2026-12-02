/** Joining the running world, the way every spec starts. */
import { baseUrl } from './foundry.mjs';

/** Pick `name` on the join screen, enter the game and wait for `ready`. */
export async function joinAs(page, name) {
  await page.goto(`${baseUrl()}/join`);
  await page.selectOption('form[name=join] select[name=userId]', { label: name });
  await page.click('form[name=join] button[name=join]');
  await page.waitForURL('**/game');
  await page.waitForFunction(() => globalThis.game?.ready === true, null, { timeout: 90_000 });
}
