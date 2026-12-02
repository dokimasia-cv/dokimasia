import type { SpellCheck } from "./types";

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const cache = new Map<string, Promise<SpellCheck>>();

async function text(url: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`dictionary returned ${res.status}`);
  return res.text();
}

// Browser only. Fetches the Hunspell dictionary once per variant.
export function loadSpell(variant: "us" | "gb"): Promise<SpellCheck> {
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
}
