/**
 * @file tests/unit/lib/grade/points.test.ts
 * @desc Every weight belongs to a rule, so the public rule list shows all points.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { expect, test } from "vitest";
import { pointsByRule } from "@/lib/grade/points";
import { RULES } from "@/lib/grade/rules";
import { W } from "@/lib/grade/weights";

test("every weight belongs to a rule, so the public rule list shows all points", () => {
  const map = pointsByRule();
  expect([...map.keys()].sort()).toEqual(RULES.map((r) => r.meta.id).sort());
  const used = new Set([...map.values()].flat().map((p) => p.key));
  // "clean" is awarded by grade() itself: it depends on what every other check found.
  expect(Object.keys(W).filter((k) => k !== "clean" && !used.has(k as keyof typeof W))).toEqual([]);
});
