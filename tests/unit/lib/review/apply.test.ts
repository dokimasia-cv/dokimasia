/**
 * @file tests/unit/lib/review/apply.test.ts
 * @desc Applying a rewrite swaps matching text in highlights, engagements and projects.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { expect, test } from "vitest";
import { applyRewrite } from "@/lib/review/apply";

test("applyRewrite swaps matching text in highlights, engagements and projects", () => {
  const r = {
    basics: {},
    work: [
      {
        name: "A",
        highlights: ["Worked on the  backend."],
        engagements: [{ name: "B", summary: "Worked on the backend." }],
      },
    ],
    projects: [{ name: "P", description: "Other." }],
  };
  const { resume, hits } = applyRewrite(r, "Worked on the backend.", "Built the backend.");
  expect(hits).toBe(2);
  expect(resume.work?.[0].highlights).toEqual(["Built the backend."]);
  expect(resume.work?.[0].engagements?.[0].summary).toBe("Built the backend.");
  expect(resume.projects?.[0].description).toBe("Other.");
});

test("trimForReview sends no contact details or settings", async () => {
  const { trimForReview } = await import("@/lib/review/parse");
  const sent = JSON.stringify(
    trimForReview({
      basics: {
        name: "Ada Lovelace",
        email: "ada@ada.dev",
        phone: "+1 555 0100",
        url: "https://ada.dev",
        label: "Engineer",
        location: { city: "London" },
        profiles: [{ url: "https://github.com/ada" }],
      },
      work: [{ name: "Co", location: "Paris", highlights: ["Built it."] }],
      meta: { dokimasia: { githubOrgs: ["secret-org"] } },
    }),
  );
  for (const leak of ["Ada", "ada.dev", "555", "London", "github.com", "secret-org", "Paris"])
    expect(sent).not.toContain(leak);
  expect(sent).toContain("Built it.");
});

test("parseReview keeps only the expected shape", async () => {
  const { parseReview } = await import("@/lib/review/parse");
  const r = parseReview({
    model: 5,
    headline: "x",
    bullets: [{ original: "a", rewrite: "b", why: {} }, null, { original: "a" }],
    questions: "no",
    cuts: [{ text: 5 }],
    html: "<img onerror=x>",
  });
  expect(r).toEqual({
    model: "",
    headline: null,
    bullets: [{ original: "a", rewrite: "b", why: "" }],
    questions: [],
    cuts: [],
  });
  expect(parseReview(null).bullets).toEqual([]);
});

test("findingsForReview leaves out evidence that quotes contact details", async () => {
  const { findingsForReview } = await import("@/lib/review/parse");
  const { grade } = await import("@/lib/grade");
  const resume = {
    basics: {
      name: "Ada Lovelace",
      email: "ada@ada.dev",
      phone: "+1 555 010 0199",
      url: "https://ada.dev",
      location: { city: "London" },
      profiles: [{ network: "GitHub", url: "https://github.com/adal" }],
    },
    work: [
      {
        name: "Co",
        position: "Engineer",
        startDate: "2020-01",
        highlights: [
          "Helped with tests and various things for the team over time.",
          "Built the dashbord used by 40,000 users, cutting load from 2.4s to 800ms.",
        ],
      },
    ],
  };
  const sent = findingsForReview(grade(resume, { region: "us", docType: "resume" }), resume);
  expect(sent.length).toBeGreaterThan(3);
  expect(JSON.stringify(sent)).not.toMatch(/ada\.dev|adal|Lovelace|555|London/);
  expect(sent.some((f) => f.evidence)).toBe(true);
});
