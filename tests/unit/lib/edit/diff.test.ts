/**
 * @file tests/unit/lib/edit/diff.test.ts
 * @desc Line diff keeps shared lines and marks added and removed ones.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { expect, test } from "vitest";
import { lineDiff } from "@/lib/edit/diff";

test("line diff keeps shared lines and marks the rest", () => {
  expect(lineDiff(["a", "b", "c"], ["a", "x", "c", "d"])).toEqual([
    { op: "same", text: "a" },
    { op: "del", text: "b" },
    { op: "add", text: "x" },
    { op: "same", text: "c" },
    { op: "add", text: "d" },
  ]);
});
