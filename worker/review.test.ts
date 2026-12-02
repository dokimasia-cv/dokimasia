import { expect, test } from "bun:test";
import { cleanReview, trimResume } from "./review.js";

test("trimResume drops contact details", () => {
  const t = trimResume({ basics: { name: "A", email: "a@b.c", phone: "1", label: "Dev", profiles: [{ url: "x" }] }, work: [] });
  expect(t.basics).toEqual({ label: "Dev", summary: undefined });
});

test("cleanReview drops invented originals, invented numbers and missing cuts", () => {
  const text = JSON.stringify({ work: [{ highlights: ["Worked on the backend for a bio-link platform with 1,500+ users.", "Helped with tests."] }] });
  const r = cleanReview(
    {
      headline: { suggestion: "Backend engineer", why: "x" },
      bullets: [
        { original: "Worked on the backend for a bio-link platform with 1,500+ users.", rewrite: "Built the backend for a bio‑link platform serving 1,500+ users.", why: "verb" },
        { original: "Helped with tests.", rewrite: "Raised test coverage to 90%.", why: "made up" },
        { original: "Not in the resume.", rewrite: "Shipped it.", why: "x" },
      ],
      questions: ["How many requests a day?"],
      cuts: [{ text: "Helped with tests.", why: "weak" }, { text: "ghost", why: "x" }],
    },
    text,
  );
  expect(r.bullets.map((b) => b.rewrite)).toEqual(["Built the backend for a bio-link platform serving 1,500+ users."]);
  expect(r.cuts.map((c) => c.text)).toEqual(["Helped with tests."]);
  expect(r.questions).toHaveLength(1);
});
