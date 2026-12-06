/**
 * @file src/lib/utils/coerce.ts
 * @desc Read untrusted JSON values field by field, with type and length caps.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

/**
 * A string, cut to a maximum length; anything else becomes "".
 * @param v - untrusted value
 * @param max - longest string kept
 */
export const str = (v: unknown, max: number): string =>
  typeof v === "string" ? v.slice(0, max) : "";

/**
 * A finite number; anything else becomes 0.
 * @param v - untrusted value
 */
export const num = (v: unknown): number => (typeof v === "number" && Number.isFinite(v) ? v : 0);

/**
 * An array cut to `n` items; anything else becomes [].
 * @param v - untrusted value
 * @param n - most items kept
 */
export const list = (v: unknown, n: number): unknown[] => (Array.isArray(v) ? v.slice(0, n) : []);

/**
 * The strings of an array, at most `n` of them, each cut to `max` characters.
 * Items that are not strings are dropped.
 * @param v - untrusted value
 * @param n - most items kept
 * @param max - longest string kept
 */
export const strs = (v: unknown, n: number, max: number): string[] =>
  Array.isArray(v)
    ? v
        .filter((x): x is string => typeof x === "string")
        .slice(0, n)
        .map((x) => x.slice(0, max))
    : [];

/**
 * A plain object; arrays, null and primitives become {}.
 * @param v - untrusted value
 */
export const obj = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
