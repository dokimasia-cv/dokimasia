/**
 * @file tests/unit/lib/grade/region.test.ts
 * @desc Region lookup rejects inherited object keys.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { expect, test } from "vitest";
import { isRegion } from "@/lib/grade/region";

test("only real region keys are regions", () => {
  expect(isRegion("us")).toBe(true);
  for (const bad of ["toString", "constructor", "__proto__", "xx", 1])
    expect(isRegion(bad)).toBe(false);
});
