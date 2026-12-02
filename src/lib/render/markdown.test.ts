import { expect, test } from "bun:test";
import { toMarkdown } from "./markdown";

test("markdown export has headings, ranges and bullets", () => {
  const md = toMarkdown({
    basics: { name: "Jane Doe", email: "jane@jane.dev" },
    work: [{ name: "Acme", position: "Engineer", startDate: "2022-01", highlights: ["Shipped checkout"] }],
  });
  expect(md).toContain("# Jane Doe");
  expect(md).toContain("### Engineer, Acme");
  expect(md).toContain("Jan 2022 - Present");
  expect(md).toContain("- Shipped checkout");
});
