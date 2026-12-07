/**
 * @file src/i18n/english.ts
 * @desc English text for code that runs outside a page: the CLI and scripts. Pages translate
 *       through next-intl or useT instead.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import { format } from "./icu";
import { NAMESPACES, type Namespace } from "./messages";
import type { Msg } from "./msg";

type Tree = { [key: string]: string | Tree };

/** English messages, read once. */
const EN: Record<string, Tree> = Object.fromEntries(
  await Promise.all(
    NAMESPACES.map(async (ns) => [ns, (await import(`../../messages/en/${ns}.json`)).default]),
  ),
);

/**
 * Format a message reference in English.
 * @param ns - the namespace its key is relative to
 * @param m - the message reference
 * @returns the English text, or the key when it is missing
 */
export const english = (ns: Namespace, m: Msg): string => {
  let node: string | Tree | undefined = EN[ns];
  for (const k of m.key.split(".")) node = typeof node === "object" ? node[k] : undefined;
  return typeof node === "string" ? format(node, m.values) : `${ns}.${m.key}`;
};
