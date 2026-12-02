import { expect, test } from 'bun:test';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

// Build first. A test that reads a stale dist/ passes without checking anything.
const root = new URL('..', import.meta.url);
execFileSync(process.execPath, ['build-tokens.mjs'], { cwd: root, stdio: 'ignore' });
const css = readFileSync(new URL('dist/tokens.css', root), 'utf8');

function block(selector) {
  const start = css.indexOf(`  ${selector} {`);
  if (start === -1) return null;
  const end = css.indexOf('\n  }', start);
  const body = css.slice(start, end).split('\n').slice(1);
  return new Map(
    body.map((line) => {
      const [name, ...value] = line.trim().replace(/;$/, '').split(': ');
      return [name, value.join(': ')];
    }),
  );
}

const light = block('[data-theme="light"]');
const foundry = block('[data-theme="foundry"]');
const lightMarker = block('.theme-light');
const darkMarker = block('.theme-dark');
const root_ = block(':root');

test('every block is present', () => {
  for (const b of [light, foundry, lightMarker, darkMarker, root_]) expect(b).not.toBeNull();
});

test('the Foundry light values are the values of data-theme="light"', () => {
  const fromMarker = new Map(
    [...lightMarker].map(([name, value]) => [name.replace('--vttf-foundry-', '--vttf-'), value]),
  );
  expect(fromMarker).toEqual(light);
});

test('the dark marker clears every variable the light marker sets', () => {
  expect([...darkMarker.keys()]).toEqual([...lightMarker.keys()]);
  for (const value of darkMarker.values()) expect(value).toBe('initial');
});

test('data-theme="foundry" falls back to the Forge dark value of each token', () => {
  for (const name of light.keys()) {
    expect(foundry.get(name)).toContain(`, ${root_.get(name)})`);
  }
});

test('data-theme="foundry" reads only Foundry variables that carry a value on a sheet', () => {
  const used = new Set(css.match(/var\(--(?!vttf-)[a-z-]+/g)?.map((v) => v.slice(4)));
  expect([...used].sort()).toEqual([
    '--color-text-primary',
    '--color-text-secondary',
    '--font-body',
    '--font-monospace',
  ]);
});

test('surfaces and accents do not read Foundry variables', () => {
  for (const name of ['--vttf-bg', '--vttf-bg-elevated', '--vttf-border', '--vttf-ember']) {
    expect(foundry.get(name)).not.toContain('var(--color-');
  }
});
