/**
 * @file src/lib/utils/number.ts
 * @desc Number helpers: clamping to a range and to a 0 to 100 score.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

/**
 * Keep a number inside a range.
 * @param v - the number
 * @param lo - lowest allowed value
 * @param hi - highest allowed value
 * @returns v, or the nearest bound
 */
export const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

/**
 * Round a raw score and keep it between 0 and 100.
 * @param n - raw score
 * @returns a whole number from 0 to 100
 * @example toScore(104.6) // 100
 */
export const toScore = (n: number): number => clamp(Math.round(n), 0, 100);
