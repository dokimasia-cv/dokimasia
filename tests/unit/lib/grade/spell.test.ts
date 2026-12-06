/**
 * @file tests/unit/lib/grade/spell.test.ts
 * @desc A failed dictionary load is not cached, so the next call retries.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { afterEach, expect, test, vi } from "vitest";
import { loadSpell } from "@/lib/grade/spell";

afterEach(() => vi.unstubAllGlobals());

test("a failed load is evicted and the next call retries", async () => {
  const fetch = vi.fn().mockResolvedValue(new Response("gone", { status: 500 }));
  vi.stubGlobal("fetch", fetch);
  await expect(loadSpell("gb")).rejects.toThrow("500");
  fetch.mockImplementation(
    async (url: string) => new Response(url.endsWith(".aff") ? "SET UTF-8\n" : "1\nhello\n"),
  );
  const check = await loadSpell("gb");
  expect(check("hello")).toBe(true);
  expect(check("helo")).toBe(false);
  expect(fetch).toHaveBeenCalledTimes(4);
});
