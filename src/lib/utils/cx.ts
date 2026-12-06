/**
 * @file src/lib/utils/cx.ts
 * @desc Joins class names, skipping falsy parts.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

/**
 * Join class names, dropping false, null, undefined and empty strings.
 * @param parts - class names or falsy values from conditions
 * @returns one space-separated class string
 * @example cx("border", on && "bg-fg") // "border bg-fg" or "border"
 */
export const cx = (...parts: (string | false | null | undefined)[]): string =>
  parts.filter(Boolean).join(" ");
