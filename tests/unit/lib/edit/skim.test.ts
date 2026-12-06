import { expect, test } from "vitest";
import { skim } from "@/lib/edit/skim";

test("keeps the two latest roles and names what is missing", () => {
  const s = skim({
    basics: { name: "Jane", summary: "hi" },
    work: [
      { name: "Acme", position: "Engineer", startDate: "2022-01", highlights: ["a", "b"] },
      { name: "Beta", startDate: "2020-01", endDate: "2021-12", highlights: ["c"] },
      { name: "Old", position: "Intern", startDate: "2019-06" },
    ],
  });
  expect(s.roles.map((r) => r.company)).toEqual(["Acme", "Beta"]);
  expect(s.skipped).toEqual({ bullets: 3, summary: true, skills: 0, projects: 0 });
  expect(s.gaps).toEqual(["The previous role has no title."]);
});
