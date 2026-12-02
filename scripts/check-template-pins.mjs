#!/usr/bin/env bun
/**
 * Keep the scaffolding templates pinned to versions that will exist.
 *
 * The templates under `packages/cli/templates/*` name `@vttforge/*` ranges for
 * the project they generate. Every one of those packages is on 0.x, where a
 * caret pins the MINOR — `^0.4.0` means `>=0.4.0 <0.5.0`. So a release taking
 * core to 0.5.0 leaves every template asking for a version that release just
 * superseded, and nothing notices: no CI job builds a scaffolded project, so
 * it only surfaces after publishing.
 *
 * A package.json printed in README.md or in the docs site goes stale the same
 * way, so every caret range there gets the same check.
 *
 * This has landed three times. The check compares each pin against the version
 * the NEXT release will publish, not the current one — because between fixing a
 * pin and the release landing, the pin legitimately names a version that does
 * not exist yet, and comparing against the current version would fail exactly
 * then.
 *
 * Those planned versions come from `changeset status --output`, which is
 * changesets' own logic and mutates nothing. Packages with no pending release
 * fall back to their current version.
 *
 * ## The second half, learned the hard way
 *
 * Keeping the pins right in the repo is not the same as shipping them. The
 * templates live inside the `@vttforge/cli` tarball, so a corrected pin only
 * reaches anyone when the CLI itself is published. It never was: the pin edits
 * rode along in other packages' releases without a changeset of their own, and
 * `pnpm create vttforge` kept scaffolding `@vttforge/core@^0.6.0` while core
 * shipped 0.10.0. Four minors of API — sheet registration, enrichers, a
 * non-Handlebars document sheet — that a new project could not see.
 *
 * Nothing catches that, because every check here passes: the repo is
 * consistent with itself and the release is consistent with the repo. The
 * released scaffold is the only thing out of step, and it is nobody's diff.
 *
 * So the second check: if a template pin has moved ahead of the published
 * version, the release has to include `@vttforge/cli` too.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import getReleasePlan from '@changesets/get-release-plan';
import { listWorkspacePackages } from './lib/workspace-packages.mjs';

// This is a command-line check. Its console output is the whole point — there
// is no other channel to report a bad pin through.

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
/** The package whose tarball carries the templates. */
const CLI_PACKAGE = '@vttforge/cli';
const templatesDir = join(repoRoot, 'packages', 'cli', 'templates');

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));

/** Current version of every workspace package, keyed by published name. */
function currentVersions() {
  const out = new Map();
  for (const { pkg } of listWorkspacePackages(repoRoot, ['packages'])) {
    if (pkg.name) out.set(pkg.name, pkg.version);
  }
  return out;
}

/**
 * What the next release publishes, per package.
 *
 * Calls changesets' own release-plan rather than reimplementing its bump
 * rules — getting those subtly wrong would make this check lie in the same
 * direction as the bug it exists to catch.
 *
 * The plan API is used instead of `changeset status` on purpose. That command
 * additionally works out where HEAD diverged from the base branch, which needs
 * a full clone and fails on CI's shallow checkout — and that step answers a
 * question this check never asks.
 *
 * The version here deliberately matches the one `@changesets/cli` depends on,
 * so this computes the same plan the real release will. Bumping it ahead of
 * the CLI would defeat the point.
 */
async function plannedVersions() {
  const fn = getReleasePlan.default ?? getReleasePlan;
  try {
    const plan = await fn(repoRoot);
    return new Map((plan.releases ?? []).map((r) => [r.name, r.newVersion]));
  } catch (err) {
    // A plan that cannot be read must not pass as "nothing pending" — that
    // would report success precisely when nothing can be seen.
    console.error('Could not compute the release plan.');
    console.error(err instanceof Error ? (err.stack ?? err.message) : String(err));
    process.exit(1);
  }
}

const current = currentVersions();
const planned = await plannedVersions();
const problems = [];

/** Record a range that the next release of its package falls outside of. */
function check(where, name, range) {
  if (!current.has(name)) return;
  const target = planned.get(name) ?? current.get(name);
  if (Bun.semver.satisfies(target, range)) return;
  problems.push({ where, name, range, target, pending: planned.has(name) });
}

// A package.json printed in the docs is copied the same way a template is.
// The generated reference is left out: it is written from the source. An exact
// version is an example of pinning one, so only caret ranges count.
const docs = ['README.md', ...new Bun.Glob('apps/docs/src/**/*.md').scanSync(repoRoot)];
for (const path of docs) {
  if (path.startsWith('apps/docs/src/reference/')) continue;
  const text = readFileSync(join(repoRoot, path), 'utf8');
  for (const [, name, range] of text.matchAll(
    /"((?:@vttforge\/|create-)[\w-]+)":\s*"(\^[^"]+)"/g,
  )) {
    check(path, name, range);
  }
}

for (const entry of readdirSync(templatesDir, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  const manifestPath = join(templatesDir, entry.name, 'package.json');
  let pkg;
  try {
    pkg = readJson(manifestPath);
  } catch {
    continue;
  }

  for (const group of ['dependencies', 'devDependencies']) {
    for (const [name, range] of Object.entries(pkg[group] ?? {})) {
      check(`packages/cli/templates/${entry.name}/package.json`, name, range);
    }
  }
}

/**
 * Pins that have moved ahead of what is published.
 *
 * A pin that names a version the workspace has not released yet was just
 * corrected for this release, and a corrected pin reaches a user only inside
 * a new CLI tarball. A bump that stays inside the pinned range (a patch on
 * `^0.11.0`) moves no pin and needs no CLI release.
 */
const movedPins = new Set();
for (const entry of readdirSync(templatesDir, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  let pkg;
  try {
    pkg = readJson(join(templatesDir, entry.name, 'package.json'));
  } catch {
    continue;
  }
  for (const group of ['dependencies', 'devDependencies']) {
    for (const [name, range] of Object.entries(pkg[group] ?? {})) {
      if (name === CLI_PACKAGE || !current.has(name)) continue;
      if (!Bun.semver.satisfies(current.get(name), range)) movedPins.add(name);
    }
  }
}
const cliUnshipped = movedPins.size > 0 && !planned.has(CLI_PACKAGE);

if (problems.length === 0 && !cliUnshipped) {
  console.log(`Template and docs pins OK: ${current.size} workspace packages checked.`);
  process.exit(0);
}

if (cliUnshipped) {
  console.error(
    `Template pins moved ahead of what is published, but ${CLI_PACKAGE} is not in this release:\n`,
  );
  for (const name of [...movedPins].sort()) {
    console.error(`  ${name} → ${planned.get(name) ?? current.get(name)}`);
  }
  console.error(
    `\nThe templates ship inside the ${CLI_PACKAGE} tarball, so a pin corrected here reaches`,
  );
  console.error('nobody until the CLI is published too. Add a patch changeset for it:\n');
  console.error(`  bun run changeset  # patch ${CLI_PACKAGE}`);
  if (problems.length === 0) process.exit(1);
  console.error('');
}

console.error('These pins name versions the next release will not publish:\n');
for (const p of problems) {
  const state = p.pending ? 'the pending release publishes' : 'the workspace is on';
  console.error(`  ${p.where}: ${p.name} pinned "${p.range}", but ${state} ${p.target}`);
}
console.error(
  '\nOn a 0.x version a caret pins the minor, so a minor bump falls outside the range.',
);
console.error('Update each pin to match.');
process.exit(1);
