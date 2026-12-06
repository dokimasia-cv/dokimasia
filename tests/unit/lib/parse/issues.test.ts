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
  ).toHaveLength(2);
  expect(parseIssues({ basics: {} })).toEqual([
    "No name was found at the top.",
    "No work, education or skills sections were found.",
  ]);
  expect(
    parseIssues({
      basics: { name: "Jane Doe", summary: "word ".repeat(300) },
      skills: [{ keywords: ["Go"] }],
    })[0],
  ).toContain("300 words");
});
