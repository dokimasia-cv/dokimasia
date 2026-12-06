/**
 * @file src/lib/grade/spell.ts
 * @desc Browser-side loader for the Hunspell dictionaries used by the spell check.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { BASE_PATH } from "@/const/site";
import type { SpellCheck } from "./types";

const cache = new Map<string, Promise<SpellCheck>>();

/**
 * Fetch a URL as text.
 * @param url - address to fetch
 * @returns the response body; throws when the response is not ok
 */
const text = async (url: string): Promise<string> => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`dictionary returned ${res.status}`);
  return res.text();
};

/**
 * Fetch the Hunspell dictionary for a spelling variant once and build a checker from it.
 * Browser only. A failed load is not kept, so the next grade tries again.
 * @param variant - "us" for en-US or "gb" for en-GB
 * @returns a promise of the checker
 */
export const loadSpell = (variant: "us" | "gb"): Promise<SpellCheck> => {
  const name = variant === "us" ? "en-US" : "en-GB";
  let pending = cache.get(name);
  if (!pending) {
    pending = (async () => {
      const [{ default: nspell }, aff, dic] = await Promise.all([
        import("nspell"),
        text(`${BASE_PATH}/dict/${name}.aff`),
        text(`${BASE_PATH}/dict/${name}.dic`),
      ]);
      const checker = nspell(aff, dic);
      return (word: string) => checker.correct(word);
    })();
    // A failed load is not kept, so the next grade tries again.
    pending.catch(() => cache.delete(name));
    cache.set(name, pending);
  }
  return pending;
};
