/**
 * @file tests/unit/lib/parse/issues.test.ts
 * @desc Issues reported about a parsed resume.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { expect, test } from "vitest";
import { parseIssues } from "@/lib/parse/issues";

test("a clean parse has no issues", () => {
  expect(
    parseIssues({ basics: { name: "Jane Doe" }, work: [{ name: "Acme", startDate: "2022-01" }] }),
  ).toEqual([]);
});

test("each sign of a bad parse is reported", () => {
  expect(
    parseIssues({ basics: { name: "Telephone: +44 7000 000000" }, work: [{ name: "Acme" }] }),
  ).toEqual([
    { key: "workspace.issues.nameContact", values: { name: "Telephone: +44 7000 000000" } },
    { key: "workspace.issues.noDates" },
  ]);
  expect(parseIssues({ basics: {} })).toEqual([
    { key: "workspace.issues.noName" },
    { key: "workspace.issues.noSections" },
  ]);
  expect(
    parseIssues({
      basics: { name: "Jane Doe", summary: "word ".repeat(300) },
      skills: [{ keywords: ["Go"] }],
    })[0],
  ).toEqual({ key: "workspace.issues.longSummary", values: { words: 300 } });
});
