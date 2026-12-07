/**
 * @file tests/unit/lib/contributors.test.ts
 * @desc Credits leave out bots and the lead, group translators by language, and survive GitHub failing.
 * @author David @dvhsh (https://dvh.sh)
 * @created Mon Dec 7, 2026
 * @modified Mon Dec 7, 2026
 */
import { describe, expect, it } from "vitest";
import { type Fetch, isBot, loadCredits } from "@/lib/contributors";

const user = (login: string, type = "User") => ({
  author: { login, type, html_url: `https://github.com/${login}` },
});

const fake: Fetch = async (path) => {
  if (path.endsWith("contents/messages"))
    return [
      { name: "en", type: "dir" },
      { name: "lt", type: "dir" },
      { name: "README.md", type: "file" },
    ];
  if (path.includes("messages%2Flt"))
    return [user("kar-rok"), user("kar-rok"), user("dvhsh"), user("claude")];
  if (path.includes("content%2Flt")) return [user("kar-rok"), user("dependabot[bot]", "Bot")];
  if (path.includes("/contributors"))
    return [
      { login: "dvhsh", type: "User", contributions: 168 },
      { login: "kar-rok", type: "User", contributions: 4 },
      { login: "someone", type: "User", contributions: 2 },
      { login: "github-actions[bot]", type: "Bot", contributions: 1 },
    ];
  return [];
};

describe("contributors", () => {
  it("knows bots and AI accounts", () => {
    expect(isBot("dependabot[bot]")).toBe(true);
    expect(isBot("Claude")).toBe(true);
    expect(isBot("anything", "Bot")).toBe(true);
    expect(isBot("kar-rok", "User")).toBe(false);
  });

  it("credits translators under their language and nowhere else", async () => {
    const c = await loadCredits(fake);
    expect(c.translations).toEqual([
      { code: "lt", people: [{ login: "kar-rok", url: "https://github.com/kar-rok", commits: 3 }] },
    ]);
    expect(c.code.map((p) => p.login)).toEqual(["someone"]);
  });

  it("gives empty lists when GitHub fails", async () => {
    expect(await loadCredits(async () => Promise.reject(new Error("down")))).toEqual({
      translations: [],
      code: [],
    });
  });
});
