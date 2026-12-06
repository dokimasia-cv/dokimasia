/**
 * @file tests/worker/review.test.ts
 * @desc Worker review route: cleaning model output, contact values and evidence checks.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { expect, test } from "vitest";
import {
  cleanReview,
  contactValues,
  resumeStrings,
  review,
  safeEvidence,
  trimResume,
  turnstileOk,
} from "../../worker/review";

test("trimResume drops contact details and unknown fields", () => {
  const t = trimResume({
    basics: { name: "A", email: "a@b.c", phone: "1", label: "Dev", profiles: [{ url: "x" }] },
    work: [
      {
        name: "Co",
        highlights: ["Did it.", { evil: 1 }, 7],
        secret: "s",
        engagements: [{ name: "Client", engagements: [{ name: "deeper" }] }],
      },
      "junk",
    ],
    meta: { dokimasia: { job: { title: "x" } } },
    __proto__: { polluted: true },
  });
  expect(t.basics).toEqual({ label: "Dev", summary: undefined });
  expect(t.work[0].highlights).toEqual(["Did it."]);
  expect(t.work[0]).not.toHaveProperty("secret");
  expect(t.work[0].engagements?.[0]).not.toHaveProperty("engagements");
  expect(t).not.toHaveProperty("meta");
  expect(JSON.stringify(t)).not.toContain("a@b.c");
  expect(trimResume("nope").work).toEqual([]);
});

const strings = resumeStrings(
  trimResume({
    work: [
      {
        url: "https://co.example",
        highlights: [
          "Worked on the backend for a bio-link platform with 1,500+ users.",
          "Helped with tests.",
          'Fixed the "big" bug.',
        ],
      },
    ],
  }),
);

test("cleanReview drops invented originals, invented numbers and missing cuts", () => {
  const r = cleanReview(
    {
      headline: { suggestion: "Backend engineer", why: "x" },
      bullets: [
        {
          original: "Worked on the backend for a bio-link platform with 1,500+ users.",
          rewrite: "Built the backend for a bio‑link platform serving 1,500+ users.",
          why: "verb",
        },
        { original: "Helped with tests.", rewrite: "Raised test coverage to 90%.", why: "made up" },
        { original: "Not in the resume.", rewrite: "Shipped it.", why: "x" },
        { original: "Helped with", rewrite: "Wrote", why: "only part of a bullet" },
        { original: 'Fixed the "big" bug.', rewrite: "Fixed the largest bug.", why: "quotes" },
      ],
      questions: ["How many requests a day?"],
      cuts: [
        { text: "Helped with tests.", why: "weak" },
        { text: "ghost", why: "x" },
      ],
    },
    strings,
  );
  expect(r.bullets.map((b) => b.rewrite)).toEqual([
    "Built the backend for a bio-link platform serving 1,500+ users.",
    "Fixed the largest bug.",
  ]);
  expect(r.cuts.map((c) => c.text)).toEqual(["Helped with tests."]);
  expect(r.questions).toHaveLength(1);
});

test("cleanReview survives a hostile or malformed model answer", () => {
  const r = cleanReview(
    {
      headline: { suggestion: "Hire me at https://evil.example", why: { a: 1 } },
      bullets: [
        {
          original: "Helped with tests.",
          rewrite: "Wrote tests, see www.evil.example for more.",
          why: "x",
        },
        null,
        "str",
        {
          original: "Helped with tests.",
          rewrite: `Wrote ${"very ".repeat(200)}long tests.`,
          why: "mail me a@b.co",
        },
      ],
      questions: { not: "an array" },
      cuts: "Helped with tests.",
      extra: "<script>alert(1)</script>",
    },
    strings,
  );
  expect(r.headline).toBeNull();
  expect(r.bullets).toHaveLength(1);
  expect(r.bullets[0].rewrite.length).toBe(400);
  expect(r.bullets[0].why).toBe("");
  expect(r.questions).toEqual([]);
  expect(r.cuts).toEqual([]);
  expect(Object.keys(r).sort()).toEqual(["bullets", "cuts", "headline", "questions"]);
  for (const junk of [null, "text", 5, []])
    expect(cleanReview(junk, strings)).toEqual({
      headline: null,
      bullets: [],
      questions: [],
      cuts: [],
    });
});

test("turnstileOk checks success, hostname and action", () => {
  const hosts = ["me.github.io", "localhost"];
  expect(turnstileOk({ success: true, hostname: "me.github.io", action: "review" }, hosts)).toBe(
    true,
  );
  expect(turnstileOk({ success: true, hostname: "localhost", action: "" }, hosts)).toBe(true);
  expect(turnstileOk({ success: true, hostname: "evil.example", action: "review" }, hosts)).toBe(
    false,
  );
  expect(turnstileOk({ success: true, hostname: "me.github.io", action: "login" }, hosts)).toBe(
    false,
  );
  expect(
    turnstileOk(
      { success: false, hostname: "me.github.io", "error-codes": ["timeout-or-duplicate"] },
      hosts,
    ),
  ).toBe(false);
  expect(turnstileOk({ success: "true", hostname: "me.github.io" }, hosts)).toBe(false);
  expect(turnstileOk(null, hosts)).toBe(false);
});

test("review rejects bad input before spending a token or quota", async () => {
  const env = {
    KV: {
      get: () => {
        throw new Error("KV touched");
      },
      put: () => {
        throw new Error("KV touched");
      },
    },
    AI: {
      run: () => {
        throw new Error("AI touched");
      },
    },
    TURNSTILE_SECRET: "s",
  };
  const post = (body: string, type = "application/json") =>
    new Request("https://w/review", { method: "POST", body, headers: { "Content-Type": type } });
  const origins = ["https://me.github.io"];
  expect((await review(post("{}", "text/plain"), env, "1.1.1.1", origins)).status).toBe(415);
  expect((await review(post("x".repeat(40_001)), env, "1.1.1.1", origins)).status).toBe(413);
  expect((await review(post("{not json"), env, "1.1.1.1", origins)).status).toBe(400);
  expect((await review(post("[1]"), env, "1.1.1.1", origins)).status).toBe(400);
  expect(
    (
      await review(
        post(JSON.stringify({ token: "t", resume: { basics: { name: "A" } } })),
        env,
        "1.1.1.1",
        origins,
      )
    ).status,
  ).toBe(400);
  // No token: refused without calling siteverify, KV or the model.
  expect(
    (
      await review(
        post(
          JSON.stringify({
            resume: { work: [{ highlights: ["Did a thing."] }] },
            findings: "nope",
          }),
        ),
        env,
        "1.1.1.1",
        origins,
      )
    ).status,
  ).toBe(403);
});

test("safeEvidence keeps contact details in findings away from the model", () => {
  const contact = contactValues({
    basics: {
      name: "Ada Lovelace",
      email: "ada@ada.dev",
      phone: "+1 (555) 010-0199",
      url: "ada.dev",
      location: { city: "London" },
      profiles: [{ url: "https://github.com/ada", username: "adal" }],
    },
  });
  for (const leak of [
    "ada@ada.dev",
    "ada@ada.dev / ada.dev",
    "https://github.com/ada",
    "github.com/ada",
    "Ada Lovelace is in the title",
    "+1 (555) 010-0199",
    "555 010 0199 55",
    "based in london",
    "www.ada.dev",
  ])
    expect([leak, safeEvidence(leak, contact)]).toEqual([leak, ""]);
  for (const ok of [
    "2 uses",
    "3 of 6",
    "Helped with tests.",
    "dashbord, mantaining",
    "cut load from 2.4s to 800ms for 40,000 users",
    "Node.js, Next.js",
  ])
    expect(safeEvidence(ok, contact)).toBe(ok);
  expect(contactValues(null)).toEqual([]);
  expect(contactValues({ basics: { name: "Al", profiles: "x" } })).toEqual([]);
});
