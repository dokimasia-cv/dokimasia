/**
 * @file tests/unit/lib/parse/ats-view.test.ts
 * @desc ATS reading order marks lines the parsed resume never got as dropped.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { expect, test } from "vitest";
import { readingOrder } from "@/lib/parse/ats-view";
import { textToDoc } from "@/lib/parse/text";

test("lines the parsed resume never got are marked dropped; headings and dates are not", () => {
  const doc = textToDoc(
    "Ada Example\nExperience\nJan 2024 - Present\nBuilt the ledger service\nZanzibar quokka telescope",
  );
  const lines = readingOrder(doc, {
    basics: { name: "Ada Example" },
    work: [{ highlights: ["Built the ledger service"] }],
  });
  expect(lines.filter((l) => !l.kept).map((l) => l.text)).toEqual(["Zanzibar quokka telescope"]);
});
