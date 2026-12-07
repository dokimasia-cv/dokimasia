/**
 * @file src/i18n/english.ts
 * @desc English text for code that runs outside a page: the CLI and scripts. Pages translate
 *       through next-intl or useT instead.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import { format } from "./icu";
import { NAMESPACES } from "./messages";
import { type Msg, resolve } from "./msg";

type Tree = { [key: string]: string | Tree };

/** English messages, read once. */
const EN: Tree = Object.fromEntries(
  await Promise.all(
    NAMESPACES.map(async (ns) => [ns, (await import(`../../messages/en/${ns}.json`)).default]),
  ),
);

/**
 * Format a message reference in English.
 * @param m - the message reference, its key namespace first, or text left untranslated
 * @returns the English text, or the key when it is missing
 */
export const english = (m: Msg | string): string =>
  typeof m === "string"
    ? m
    : resolve(m, (key, values) => {
        let node: string | Tree | undefined = EN;
        for (const k of key.split(".")) node = typeof node === "object" ? node[k] : undefined;
        return typeof node === "string" ? format(node, values) : key;
      });
