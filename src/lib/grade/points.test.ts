import { expect, test } from "bun:test";
import { RULES } from "./rules";
import { pointsByRule } from "./points";
import { W } from "./weights";

test("every weight belongs to a rule, so the public rule list shows all points", () => {
  const map = pointsByRule();
  expect([...map.keys()].sort()).toEqual(RULES.map((r) => r.meta.id).sort());
  const used = new Set([...map.values()].flat().map((p) => p.key));
  expect(Object.keys(W).filter((k) => !used.has(k as keyof typeof W))).toEqual([]);
});
