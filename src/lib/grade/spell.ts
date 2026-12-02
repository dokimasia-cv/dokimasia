import type { SpellCheck } from "./types";

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const cache = new Map<string, Promise<SpellCheck>>();

// Browser only. Fetches the Hunspell dictionary once per variant.
export function loadSpell(variant: "us" | "gb"): Promise<SpellCheck> {
  const name = variant === "us" ? "en-US" : "en-GB";
  let pending = cache.get(name);
  if (!pending) {
    pending = (async () => {
      const [{ default: nspell }, aff, dic] = await Promise.all([
        import("nspell"),
        fetch(`${BASE_PATH}/dict/${name}.aff`).then((r) => r.text()),
        fetch(`${BASE_PATH}/dict/${name}.dic`).then((r) => r.text()),
      ]);
      const checker = nspell(aff, dic);
      return (word: string) => checker.correct(word);
    })();
    cache.set(name, pending);
  }
  return pending;
}
