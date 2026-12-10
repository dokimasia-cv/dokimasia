/**
 * @file tests/unit/data/studies.test.ts
 * @desc Every cited study has a DOI, a unique id and names only rules that exist.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { expect, test } from "vitest";
import { STUDIES } from "@/data/studies";
import { RULES } from "@/lib/grade";

test("every study has a DOI, a unique id and names only real rules", () => {
  const rules = new Set(RULES.map((r) => r.meta.id));
  expect(new Set(STUDIES.map((s) => s.id)).size).toBe(STUDIES.length);
  for (const s of STUDIES) {
    expect(s.doi).toMatch(/^10\.\d{4,}\//);
    for (const r of s.rules) expect(rules.has(r)).toBe(true);
  }
});

test("every study has a finding and a population for /sources", async () => {
  const { studies } = (await import("../../../messages/en/sources.json")).default as {
    studies: Record<string, { finding?: string; population?: string }>;
  };
  for (const s of STUDIES) {
    expect(studies[s.id]?.finding, s.id).toBeTruthy();
    expect(studies[s.id]?.population, s.id).toBeTruthy();
  }
});
