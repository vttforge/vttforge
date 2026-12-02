/**
 * The object helpers the mock shares: data operators, `expandObject` and
 * `mergeObject`.
 *
 * Document `update` and `foundry.utils.mergeObject` both merge through here,
 * so the two cannot drift apart.
 */

/** Marks a key for removal in an update. The global `_del` is an instance. */
export class ForcedDeletion {}

/** Marks a value that replaces what is there instead of merging into it. */
export class ForcedReplacement {
  readonly value: unknown;

  constructor(value: unknown) {
    this.value = value;
  }

  static create(value: unknown): ForcedReplacement {
    return new ForcedReplacement(value);
  }
}

/** The global `_del`. */
export const deletion = new ForcedDeletion();

/** The global `_replace(value)`. */
export const replace = (value: unknown): ForcedReplacement => ForcedReplacement.create(value);

export interface MergeObjectOptions {
  /** Add keys the original lacks at the top level. Default `true`. */
  insertKeys?: boolean;
  /** Add keys the original lacks inside nested objects. Default `true`. */
  insertValues?: boolean;
  /** Replace values the original already has. Default `true`. */
  overwrite?: boolean;
  /** Merge nested objects instead of replacing them. Default `true`. */
  recursive?: boolean;
  /** Change the original instead of a copy. Default `true`. */
  inplace?: boolean;
  /** Throw when an overwrite changes a value's type. Default `false`. */
  enforceTypes?: boolean;
  /** Apply `ForcedDeletion` and `ForcedReplacement` values. Default `false`. */
  applyOperators?: boolean;
}

/** A plain object, with `Object.prototype` or none, as Foundry counts it. */
export function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

/** Deep equality for the values a setting holds. */
export function isEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((entry, index) => isEqual(entry, b[index]));
  }
  if (isPlainObject(a) && isPlainObject(b)) {
    const keys = Object.keys(a);
    return (
      keys.length === Object.keys(b).length &&
      keys.every((key) => Object.hasOwn(b, key) && isEqual(a[key], b[key]))
    );
  }
  return false;
}

/** Copies plain objects and arrays. Anything else is kept by reference. */
export function cloneValue<T>(value: T): T {
  if (Array.isArray(value)) return value.map((entry) => cloneValue(entry)) as T;
  if (isPlainObject(value)) {
    const out: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value)) out[key] = cloneValue(entry);
    return out as T;
  }
  return value;
}

/** `{'system.hp.value': 3}` becomes `{system: {hp: {value: 3}}}`. */
export function expandObject(flat: object): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [path, value] of Object.entries(flat)) {
    const parts = path.split('.');
    const last = parts.pop();
    if (!last) continue;
    let target = out;
    for (const part of parts) {
      if (!isPlainObject(target[part])) target[part] = {};
      target = target[part] as Record<string, unknown>;
    }
    target[last] = value;
  }
  return out;
}

function typeName(value: unknown): string {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'Array';
  if (isPlainObject(value)) return 'Object';
  return typeof value;
}

type Resolved = Required<MergeObjectOptions>;

function mergeInto(
  target: Record<string, unknown>,
  source: Record<string, unknown>,
  options: Resolved,
  depth: number,
  inserting: boolean,
): void {
  for (const [key, value] of Object.entries(source)) {
    if (!Object.hasOwn(target, key)) {
      const allowed = inserting || (depth === 0 ? options.insertKeys : options.insertValues);
      // Deleting a key that is not there leaves nothing behind.
      if (allowed && !(value instanceof ForcedDeletion)) assign(target, key, value, options, depth);
      continue;
    }

    if (value instanceof ForcedDeletion && options.applyOperators) {
      if (options.overwrite) delete target[key];
      continue;
    }

    const current = target[key];
    if (options.recursive && isPlainObject(value) && isPlainObject(current)) {
      mergeInto(current, value, options, depth + 1, inserting);
      continue;
    }
    if (!options.overwrite) continue;
    if (options.enforceTypes && current !== undefined && typeName(current) !== typeName(value)) {
      throw new Error(
        `Mismatched data types encountered during object merge: ${typeName(current)} and ${typeName(value)} at "${key}"`,
      );
    }
    assign(target, key, value, options, depth);
  }
}

/** Store a value as a copy, applying operators nested inside it when asked. */
function assign(
  target: Record<string, unknown>,
  key: string,
  value: unknown,
  options: Resolved,
  depth: number,
): void {
  if (options.applyOperators && value instanceof ForcedReplacement) {
    target[key] = cloneValue(value.value);
    return;
  }
  if (options.applyOperators && isPlainObject(value)) {
    const fresh: Record<string, unknown> = {};
    mergeInto(fresh, value, options, depth + 1, true);
    target[key] = fresh;
    return;
  }
  target[key] = cloneValue(value);
}

/**
 * A deep merge, in place by default, with the options Foundry documents.
 *
 * Dotted keys in `other` are expanded first. Arrays replace, they never merge.
 */
export function mergeObject<T extends object>(
  original: T,
  other: object = {},
  options: MergeObjectOptions = {},
): T & Record<string, unknown> {
  const resolved: Resolved = {
    insertKeys: true,
    insertValues: true,
    overwrite: true,
    recursive: true,
    inplace: true,
    enforceTypes: false,
    applyOperators: false,
    ...options,
  };
  const target = (resolved.inplace ? original : cloneValue(original)) as Record<string, unknown>;
  const source = Object.keys(other).some((key) => key.includes('.')) ? expandObject(other) : other;
  mergeInto(target, source as Record<string, unknown>, resolved, 0, false);
  return target as T & Record<string, unknown>;
}
