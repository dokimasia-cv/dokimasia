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

test("sections print in the stored order, then the rest in the default order", () => {
  const md = toMarkdown({
    basics: { name: "Jane Doe" },
    work: [{ name: "Acme", position: "Engineer", startDate: "2022-01" }],
    education: [{ institution: "State University", studyType: "BSc", score: "3.9" }],
    volunteer: [{ organization: "Code Club", position: "Mentor", startDate: "2022-03", highlights: ["Taught 20 students"] }],
    awards: [{ title: "Hackathon Winner", awarder: "City Hack", date: "2023-05" }],
    certificates: [{ name: "Cloud Architect", issuer: "Example", date: "2024-02" }],
    publications: [{ name: "Caching at Scale", publisher: "Example Conf", releaseDate: "2024-09", url: "https://example.dev/talk" }],
    languages: [{ language: "English", fluency: "Native" }, { language: "Spanish" }],
    interests: [{ name: "Chess", keywords: ["rapid"] }],
    meta: { offerready: { sectionOrder: ["education", "work"] } },
  });
  expect(md.match(/^## .+$/gm)).toEqual(["## Education", "## Experience", "## Volunteering", "## Awards", "## Certifications", "## Publications", "## Languages", "## Interests"]);
  expect(md).toContain("- **State University**, BSc, GPA 3.9\n");
  expect(md).toContain("- **Hackathon Winner**, City Hack (May 2023)");
  expect(md).toContain("- **Caching at Scale**, Example Conf (Sep 2024) · https://example.dev/talk");
  expect(md).toContain("English (Native), Spanish");
  expect(md).toContain("Chess (rapid)");
});
