/**
 * Checking a payload another client sent.
 *
 * The schema is the one language a system already writes: the fields of a data
 * model. A type annotation on a handler is a promise the sender never made, so
 * the payload is checked when it arrives.
 *
 * Nothing is converted to make it fit. Foundry's own cleaning turns `"5"` into
 * `5` and clamps a number to its range, which is right for a form and wrong
 * here: a payload that does not match was written by hand or by a different
 * version, and guessing what it meant is how a bad value gets in. So:
 *
 * - A value of the wrong type, out of range or not among the choices is refused.
 * - A key that is missing takes the field's `initial`. With none, a required
 *   field is refused.
 * - A key the schema does not name is dropped, at every level.
 * - A key Foundry reads as an instruction is refused: a path (`"hp.value"`) or
 *   an old deletion or replacement key (`"-=hp"`, `"==hp"`).
 */

import type { FieldInstance } from './data/fields.js';
import type { InferSchema } from './data/infer-schema.js';
import { VttfError } from './errors/registry.js';

/** A schema, as a function: `fields()` reads a global that has to exist first. */
export type PayloadSchema<S extends Record<string, FieldInstance> = Record<string, FieldInstance>> =
  () => S;

/** What a field says went wrong. A schema nests one per field, a list one per entry. */
interface Failure {
  readonly message?: string;
  readonly fields?: Record<string, Failure>;
  readonly elements?: readonly { readonly id?: unknown; readonly failure?: Failure }[];
}

/** The parts of a Foundry field this stands on. */
interface RuntimeField {
  readonly fields?: Record<string, RuntimeField>;
  getInitialValue(source: Record<string, unknown>): unknown;
  clean(value: unknown, options?: Record<string, unknown>): unknown;
  validate(value: unknown, options?: Record<string, unknown>): Failure | undefined;
  initialize(value: unknown, model: unknown, options?: Record<string, unknown>): unknown;
}

type SchemaFieldCtor = new (fields: Record<string, FieldInstance>) => RuntimeField;

function schemaFieldClass(): SchemaFieldCtor {
  const ctor = (
    globalThis as { foundry?: { data?: { fields?: { SchemaField?: SchemaFieldCtor } } } }
  ).foundry?.data?.fields?.SchemaField;
  if (typeof ctor !== 'function') {
    throw new VttfError(
      'VTTF-0002',
      'foundry.data.fields.SchemaField is not available, so a payload cannot be checked against its schema.',
    );
  }
  return ctor;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

/**
 * Every field that failed, as `path: reason`. The outer failure of a schema
 * names the check that ran, not the field, so only the innermost ones count.
 */
function describeFailure(failure: Failure, path = ''): string[] {
  const at = (key: unknown) => (path ? `${path}.${key}` : String(key));
  const inner = [
    ...Object.entries(failure.fields ?? {}).flatMap(([key, entry]) =>
      describeFailure(entry, at(key)),
    ),
    ...(failure.elements ?? []).flatMap((entry) =>
      entry.failure ? describeFailure(entry.failure, at(entry.id)) : [],
    ),
  ];
  if (inner.length > 0) return inner;
  const reason = failure.message || 'is not valid';
  return [path ? `${path}: ${reason}` : reason];
}

/** The first key, at any depth, that Foundry would expand or act on. */
function instructionKey(value: unknown): string | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  for (const [key, entry] of Object.entries(value)) {
    if (key.includes('.') || key.startsWith('-=') || key.startsWith('==')) return key;
    const nested = instructionKey(entry);
    if (nested !== undefined) return nested;
  }
  return undefined;
}

/**
 * Build the check for one schema. The schema function runs on the first
 * payload, when Foundry is there, and once.
 */
export function payloadParser<S extends Record<string, FieldInstance>>(
  name: string,
  schema: PayloadSchema<S>,
): (payload: unknown) => InferSchema<S> {
  let field: RuntimeField | undefined;

  return (payload) => {
    field ??= new (schemaFieldClass())(schema());
    if (payload !== undefined && !isPlainObject(payload)) {
      throw new VttfError('VTTF-0018', `"${name}" takes an object, and was sent something else.`);
    }

    const instruction = instructionKey(payload);
    if (instruction !== undefined) {
      throw new VttfError(
        'VTTF-0018',
        `"${name}" was sent the key ${JSON.stringify(instruction)}, which Foundry would act on rather than store.`,
      );
    }

    // A copy, because cleaning writes into what it is given and on the sender's
    // own client that is the caller's object.
    const given: Record<string, unknown> = structuredClone(payload ?? {});
    for (const [key, child] of Object.entries(field.fields ?? {})) {
      if (given[key] === undefined) given[key] = child.getInitialValue(given);
    }
    const failure = field.validate(given);
    if (failure) {
      throw new VttfError(
        'VTTF-0018',
        `"${name}" was sent a payload that does not match its schema. ${describeFailure(failure).join('; ')}`,
      );
    }
    // Everything valid survives cleaning unchanged. What it does here is drop
    // the keys nobody declared.
    const clean = field.clean(given, { prune: true });
    return field.initialize(clean, null) as InferSchema<S>;
  };
}
