/**
 * @file src/i18n/msg.ts
 * @desc Text produced by library code (errors, warnings, findings) travels as a message key with
 *       values, and the component that shows it translates it. Library code stays free of
 *       locale and React.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

/** A full message key, namespace first ("editor.checks.url"), with its argument values. */
export type Msg = { key: string; values?: Record<string, string | number | Msg> };

/**
 * Build a Msg.
 * @param key - the full message key, namespace first
 * @param values - its arguments
 * @returns the message reference
 */
export const msg = (key: string, values?: Msg["values"]): Msg =>
  values ? { key, values } : { key };

/**
 * Resolve a message reference with a formatter, translating any values that are themselves
 * message references (a region name inside a finding).
 * @param m - the reference
 * @param text - formats one key with plain values
 * @returns the text
 */
export const resolve = (
  m: Msg,
  text: (key: string, values: Record<string, string | number>) => string,
): string => {
  const values: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(m.values ?? {}))
    values[k] = typeof v === "object" ? resolve(v, text) : v;
  return text(m.key, values);
};

/** An error whose text is a message reference, so the page can show it in its own language. */
export class MsgError extends Error {
  /** What to tell the user. */
  readonly text: Msg;
  /**
   * @param text - the message to show
   */
  constructor(text: Msg) {
    super(text.key);
    this.text = text;
  }
}

/**
 * The text to show for a caught error: its message reference when it has one, otherwise its
 * plain message.
 * @param e - what was caught
 * @returns a message reference or text
 */
export const errorText = (e: unknown): Msg | string =>
  e instanceof MsgError ? e.text : e instanceof Error ? e.message : String(e);
