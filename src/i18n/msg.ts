/**
 * @file src/i18n/msg.ts
 * @desc Text produced by library code (errors, warnings, findings) travels as a message key with
 *       values, and the component that shows it translates it. Library code stays free of
 *       locale and React.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

/** A message key, relative to the namespace that shows it, with its argument values. */
export type Msg = { key: string; values?: Record<string, string | number> };

/**
 * Build a Msg.
 * @param key - the message key
 * @param values - its arguments
 * @returns the message reference
 */
export const msg = (key: string, values?: Msg["values"]): Msg =>
  values ? { key, values } : { key };
