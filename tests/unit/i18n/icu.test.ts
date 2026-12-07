/**
 * @file tests/unit/i18n/icu.test.ts
 * @desc The in-house ICU subset must format every English message exactly as next-intl does,
 *       since the server renders with next-intl and the client with icu.ts. Also checks the
 *       pseudo-locale keeps each message's arguments.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createTranslator } from "next-intl";
import { describe, expect, it } from "vitest";
import { format, type Part, parse, signature } from "@/i18n/icu";
import { pseudo } from "@/i18n/pseudo";

type Tree = { [k: string]: string | Tree };

const DIR = join(import.meta.dirname, "../../../messages/en");

/** Every English message as [namespace.key, text]. */
const all: [string, string][] = readdirSync(DIR)
  .filter((f) => f.endsWith(".json"))
  .flatMap((f) => {
    const walk = (t: Tree, p: string): [string, string][] =>
      Object.entries(t).flatMap(([k, v]) =>
        typeof v === "string" ? [[`${p}.${k}`, v] as [string, string]] : walk(v, `${p}.${k}`),
      );
    return walk(JSON.parse(readFileSync(join(DIR, f), "utf8")), f.replace(/\.json$/, ""));
  });

/**
 * Value sets that reach every branch of a message: each plural count and select case.
 * @param parts - the parsed message
 * @returns one value object per combination tried
 */
const samples = (parts: Part[]): Record<string, unknown>[] => {
  const base: Record<string, unknown> = {};
  const branches: [string, unknown[]][] = [];
  const walk = (ps: Part[]) => {
    for (const p of ps) {
      if (p.type === "arg") base[p.name] ??= `«${p.name}»`;
      else if (p.type === "tag") {
        base[p.name] = (chunks: string[]) => `<${p.name}>${chunks.join("")}</${p.name}>`;
        walk(p.children);
      } else if (p.type === "plural") {
        branches.push([p.name, [0, 1, 2, 5, 1200]]);
        for (const c of Object.values(p.cases)) walk(c);
      } else if (p.type === "select") {
        branches.push([p.name, [...Object.keys(p.cases), "zzz"]]);
        for (const c of Object.values(p.cases)) walk(c);
      }
    }
  };
  walk(parts);
  let out = [base];
  for (const [name, vals] of branches)
    out = out.flatMap((o) => vals.map((v) => ({ ...o, [name]: v })));
  return out;
};

describe("icu subset", () => {
  it("has messages to check", () => {
    expect(all.length).toBeGreaterThan(10);
  });

  it("formats every English message like next-intl", () => {
    for (const [key, src] of all) {
      const theirs = createTranslator({ locale: "en", messages: { m: src } });
      for (const values of samples(parse(src))) {
        const expected = theirs.markup("m", values as never);
        expect(format(src, values as never, "en"), key).toBe(expected);
      }
    }
  });

  it("reads ICU apostrophes like next-intl", () => {
    for (const src of [
      "don't",
      "it''s",
      "'{literal}'",
      "a '<b>' tag",
      "{n, plural, other {'#' is #}}",
    ]) {
      const theirs = createTranslator({ locale: "en", messages: { m: src } });
      expect(format(src, { n: 3 })).toBe(theirs.markup("m", { n: 3 } as never));
    }
  });

  it("rejects what it does not support", () => {
    expect(() => parse("{d, date, short}")).toThrow();
    expect(() => parse("{n, plural, one {x}}")).toThrow();
    expect(() => parse("<b>open")).toThrow();
  });
});

describe("pseudo-locale", () => {
  it("keeps every message's arguments", () => {
    for (const [key, src] of all) {
      const p = pseudo(src);
      expect(signature(parse(p)), key).toEqual(signature(parse(src)));
      expect(p.length, key).toBeGreaterThan(src.length);
    }
  });
});
