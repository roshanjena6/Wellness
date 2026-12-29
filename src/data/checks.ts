/** Small building blocks for checking the shape of saved data. */
export type Check<Value> = (value: unknown) => value is Value;

export const text: Check<string> = (value) => typeof value === "string";
export const number: Check<number> = (value): value is number => typeof value === "number" && Number.isFinite(value);
export const flag: Check<boolean> = (value) => typeof value === "boolean";

/** A string that Date.parse understands. */
export const instant: Check<string> = (value): value is string => text(value) && !Number.isNaN(Date.parse(value));
export const day: Check<string> = (value): value is string =>
  text(value) && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
export const clock: Check<string> = (value): value is string => text(value) && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);

export const oneOf =
  <const Value extends string | number>(...values: readonly Value[]): Check<Value> =>
  (value): value is Value =>
    (values as readonly unknown[]).includes(value);
export const orNull =
  <Value>(check: Check<Value>): Check<Value | null> =>
  (value): value is Value | null =>
    value === null || check(value);
export const list =
  <Value>(check: Check<Value>): Check<Value[]> =>
  (value): value is Value[] =>
    Array.isArray(value) && value.every(check);

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export const record =
  <Value>(check: Check<Value>): Check<Record<string, Value>> =>
  (value): value is Record<string, Value> =>
    isObject(value) && Object.values(value).every(check);

/** Every field of the type needs a check, so a new field can't be forgotten here. */
export const shape = <Value extends object>(checks: { [Key in keyof Value]-?: Check<Value[Key]> }): Check<Value> => {
  const entries = Object.entries(checks) as [string, Check<unknown>][];
  return (value): value is Value => isObject(value) && entries.every(([key, check]) => check(value[key]));
};
