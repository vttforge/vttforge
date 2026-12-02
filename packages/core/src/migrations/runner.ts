/**
 * `createMigrationRunner`: declarative schema migrations for Foundry systems.
 *
 * Replaces the copy-pasted "schemaVersion setting + Hooks.once('ready') +
 * isNewerVersion compare + sequential await" pattern that every system
 * eventually grows on its own. The runner owns no hooks: call
 * `register()` from your `init` hook and `run()` from your `ready` hook.
 * `run()` does its work on the active Gamemaster's client and returns at once
 * on every other.
 *
 * Versions are semver strings, compared with `foundry.utils.isNewerVersion`.
 * The data lives in a per-system world setting and lines up cleanly with
 * the manifest's `flags.<id>.needsMigrationVersion` /
 * `compatibleMigrationVersion`.
 *
 * Failures advance `schemaVersion` only past migrations that *completed*. A
 * mid-sequence throw leaves the world at the last successful version so the
 * retry on the next world load picks up exactly where it failed.
 */

import { isActiveGm } from '../active-gm.js';
import { VttfError } from '../errors/registry.js';
import type { Game, GameSettingsApi } from '../foundry-globals.js';
import type {
  Migration,
  MigrationLogger,
  MigrationRunner,
  MigrationRunnerOptions,
} from './types.js';

const DEFAULT_SETTING_KEY = 'schemaVersion';
const INITIAL_VERSION = '0.0.0';

interface FoundryUtilsApi {
  isNewerVersion?: (next: string, current: string) => boolean;
}

interface FoundryUiNotifications {
  info?: (msg: string) => unknown;
  warn?: (msg: string) => unknown;
  error?: (msg: string) => unknown;
}

function resolveIsNewerVersion(): (next: string, current: string) => boolean {
  const foundry = (globalThis as Record<string, unknown>).foundry as
    | { utils?: FoundryUtilsApi }
    | undefined;
  const fn = foundry?.utils?.isNewerVersion;
  if (typeof fn === 'function') return fn;
  // Last-resort fallback for non-Foundry runtimes: naive numeric semver compare.
  // Real consumers always run inside Foundry where the proper comparator exists.
  return naiveIsNewerVersion;
}

function naiveIsNewerVersion(next: string, current: string): boolean {
  const parse = (v: string): number[] =>
    v.split('.').map((part) => {
      const n = Number.parseInt(part, 10);
      return Number.isNaN(n) ? 0 : n;
    });
  const a = parse(next);
  const b = parse(current);
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const ai = a[i] ?? 0;
    const bi = b[i] ?? 0;
    if (ai > bi) return true;
    if (ai < bi) return false;
  }
  return false;
}

function resolveSettings(): GameSettingsApi {
  const game = (globalThis as Record<string, unknown>).game as
    | { settings?: GameSettingsApi }
    | undefined;
  const settings = game?.settings;
  if (
    settings === undefined ||
    typeof settings.register !== 'function' ||
    typeof settings.get !== 'function' ||
    typeof settings.set !== 'function'
  ) {
    throw new VttfError(
      'VTTF-0002',
      'globalThis.game.settings is not available. Call createMigrationRunner().register() inside the Foundry runtime (or pass an explicit settings adapter in MigrationRunnerOptions).',
    );
  }
  return settings;
}

function resolveLogger(): MigrationLogger {
  const ui = (globalThis as Record<string, unknown>).ui as
    | { notifications?: FoundryUiNotifications }
    | undefined;
  const notifications = ui?.notifications;
  return {
    info(message) {
      // biome-ignore lint/suspicious/noConsole: console.info is the only Foundry-portable info-level logger
      console.info(message);
      notifications?.info?.(message);
    },
    warn(message) {
      console.warn(message);
      notifications?.warn?.(message);
    },
    error(message) {
      console.error(message);
      notifications?.error?.(message);
    },
  };
}

function lastVersion(migrations: ReadonlyArray<Migration>): string {
  return migrations.at(-1)?.version ?? INITIAL_VERSION;
}

function assertAscending(
  migrations: ReadonlyArray<Migration>,
  isNewer: (next: string, current: string) => boolean,
): void {
  for (let i = 1; i < migrations.length; i++) {
    const prevMig = migrations[i - 1];
    const nextMig = migrations[i];
    // Loop bounds guarantee both indices are valid; the explicit guard
    // exists to satisfy TypeScript's flow analysis without a non-null
    // assertion.
    if (prevMig === undefined || nextMig === undefined) continue;
    if (!isNewer(nextMig.version, prevMig.version)) {
      throw new VttfError(
        'VTTF-0004',
        `Migration list out of order: ${nextMig.version} must be newer than ${prevMig.version}.`,
      );
    }
  }
}

/**
 * Build a migration runner for a package. See module header for the failure
 * semantics; see `Migration` JSDoc for the per-entry shape.
 *
 * @example
 * ```ts
 * const migrations = createMigrationRunner({
 *   packageId: 'my-system',
 *   migrations: [
 *     { version: '1.0.0', description: 'Rename bio → biography', fn: migrateV1 },
 *     { version: '2.0.0', description: 'Add hp.temp', fn: migrateV2 },
 *   ],
 *   compatibleVersion: '0.9.0',
 * });
 *
 * registerSystem({
 *   id: 'my-system',
 *   onAfterInit: () => migrations.register(),
 *   onReady: () => migrations.run(),
 * });
 * ```
 */
export function createMigrationRunner(options: MigrationRunnerOptions): MigrationRunner {
  // `systemId` is the old name for the same thing. A caller that passes
  // neither gets the same complaint the old signature gave for an empty id.
  const packageId = options.packageId ?? options.systemId;
  if (typeof packageId !== 'string' || packageId === '') {
    throw new VttfError(
      'VTTF-0017',
      'createMigrationRunner() needs a packageId. It is the game.settings namespace the schemaVersion is stored under.',
    );
  }
  const settingKey = options.settingKey ?? DEFAULT_SETTING_KEY;
  const target = lastVersion(options.migrations);
  const settingsOverride = options.settings;
  const loggerOverride = options.logger;
  const isNewerOverride = options.isNewerVersion;

  return {
    targetVersion: target,

    register(): void {
      const settings = settingsOverride ?? resolveSettings();
      settings.register<string>(packageId, settingKey, {
        name: 'Schema Version',
        hint: 'Internal schema version for VTTForge data migration tracking. Do not edit by hand.',
        scope: 'world',
        config: false,
        type: String,
        default: INITIAL_VERSION,
      });
    },

    async run(): Promise<ReadonlyArray<string>> {
      if (options.migrations.length === 0) return [];
      // Two Gamemasters online would otherwise rewrite the same world at once.
      // No `game.user` means no Foundry: a test, or an adapter was passed in.
      const game = (globalThis as { game?: Game }).game;
      if (game?.user && !isActiveGm(game)) return [];

      const settings = settingsOverride ?? resolveSettings();
      const logger = loggerOverride ?? resolveLogger();
      const isNewer = isNewerOverride ?? resolveIsNewerVersion();

      assertAscending(options.migrations, isNewer);

      const stored = settings.get<string>(packageId, settingKey);
      const current = stored ?? INITIAL_VERSION;

      if (options.compatibleVersion !== undefined) {
        if (isNewer(options.compatibleVersion, current)) {
          throw new VttfError(
            'VTTF-0005',
            `World schemaVersion ${current} is older than ${packageId}'s compatibleVersion ${options.compatibleVersion}. Upgrade through an intermediate release first.`,
          );
        }
      }

      const pending = options.migrations.filter((m) => isNewer(m.version, current));
      if (pending.length === 0) return [];

      if (
        options.confirm &&
        (await options.confirm({ from: current, to: target, pending })) !== true
      ) {
        logger.warn(`${packageId} | Migration to ${target} was not confirmed. Nothing changed.`);
        return [];
      }

      const ran: string[] = [];
      let lastApplied = current;
      logger.warn(
        `${packageId} | Running ${pending.length} pending migration(s) from ${current} to ${target}.`,
      );

      for (const migration of pending) {
        const label = migration.description
          ? `${migration.version}: ${migration.description}`
          : migration.version;
        logger.info(`${packageId} | Migrating to ${label}`);
        try {
          await migration.fn();
        } catch (cause) {
          if (isNewer(lastApplied, current)) {
            await settings.set(packageId, settingKey, lastApplied);
          }
          throw new VttfError(
            'VTTF-0004',
            `Migration to ${label} failed for "${packageId}". schemaVersion left at ${lastApplied}.`,
            { cause },
          );
        }
        await settings.set(packageId, settingKey, migration.version);
        lastApplied = migration.version;
        ran.push(migration.version);
      }

      logger.info(`${packageId} | Migration complete. schemaVersion = ${target}.`);
      return ran;
    },
  };
}
