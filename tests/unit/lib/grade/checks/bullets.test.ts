/**
 * @file tests/unit/lib/grade/checks/bullets.test.ts
 * @desc Bullet checks: length, impact scores, numbers and writing style.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { describe, expect, test } from "vitest";
import { grade } from "@/lib/grade";
import { all, find, job, resume, US } from "./helpers";

describe("bullets", () => {
  test("-ing opener in an ended role only", () => {
    expect(
      find(
        resume({ work: [job(["Developing internal tools for the support team"])] }),
        "gerund-opener",
      )?.path,
    ).toBe("work[0].highlights[0]");
    expect(
      find(
        resume({
          work: [job(["Developing internal tools for the support team"], { endDate: undefined })],
        }),
        "gerund-opener",
      ),
    ).toBeUndefined();
    expect(
      find(
        resume({ work: [job(["Engineering lead for the payments platform team"])] }),
        "gerund-opener",
      ),
    ).toBeUndefined();
  });
  test("mixed trailing periods", () => {
    const mixed = [
      "Built the billing service.",
      "Shipped the mobile app.",
      "Wrote the on-call runbook",
      "Cut build times in half",
      "Led the migration to Postgres",
    ];
    const f = find(resume({ work: [job(mixed)] }), "trailing-period");
    expect(f?.paths).toEqual(["work[0].highlights[0]", "work[0].highlights[1]"]);
    expect(f?.fix).toBe("bullet-periods");
    expect(
      find(resume({ work: [job(mixed.map((b) => b.replace(/\.$/, "")))] }), "trailing-period"),
    ).toBeUndefined();
  });
  test("filler words, but not technical uses of similar words", () => {
    expect(
      find(
        resume({ work: [job(["Successfully utilized Redis in order to cache sessions"])] }),
        "filler",
      )?.evidence,
    ).toContain("successfully");
    expect(
      find(
        resume({ work: [job(["Moved dynamic routing onto dedicated servers for the API"])] }),
        "filler",
      ),
    ).toBeUndefined();
  });
  test("near-duplicate bullets", () => {
    const a = "Built a data pipeline in Python that processes 2M events per day";
    expect(
      find(
        resume({ work: [job([a]), job([a.replace("2M", "3M")], { name: "Globex" })] }),
        "duplicate-bullet",
      )?.paths,
    ).toHaveLength(2);
    expect(
      find(
        resume({ work: [job([a, "Led the on-call rotation for a team of six engineers"])] }),
        "duplicate-bullet",
      ),
    ).toBeUndefined();
  });
  test("bullets per role", () => {
    const three = [
      "Built the billing service in Go",
      "Shipped the mobile app to 10k users",
      "Led the migration to Postgres",
    ];
    expect(
      find(
        resume({ work: [job(["Wrote features for the web app"]), job(three, { name: "Globex" })] }),
        "bullets-few",
      )?.path,
    ).toBe("work[0]");
    expect(find(resume({ work: [job(three)] }), "bullets-few")).toBeUndefined();
    expect(
      find(
        resume({
          work: [
            job(
              Array.from({ length: 8 }, (_, i) => `Shipped feature number ${i} to the customers`),
            ),
          ],
        }),
        "bullets-many",
      ),
    ).toBeDefined();
  });
});

describe("impact", () => {
  const edu = (endDate: string) => [{ institution: "State University", score: "3.9", endDate }];
  test("GPA is stale at 8+ years and strong while studying", () => {
    const senior = resume({ work: [job([], { startDate: "2012-01" })], education: edu("2011") });
    const student = resume({ education: [{ ...edu("2027")[0], startDate: "2023" }] });
    expect(find(senior, "gpa-stale")).toBeDefined();
    expect(find(senior, "gpa-strong")).toBeUndefined();
    expect(find(student, "gpa-strong")).toBeDefined();
    expect(find(student, "gpa-stale")).toBeUndefined();
  });
  test("work without any dates", () => {
    expect(
      find(resume({ work: [{ name: "Acme", position: "Engineer" }] }), "no-dates"),
    ).toBeDefined();
    expect(find(resume({ work: [job([])] }), "no-dates")).toBeUndefined();
  });
  test("senior title under three years, not with more", () => {
    const at = (startDate: string) =>
      resume({
        basics: { name: "Jo", label: "Senior Engineer" },
        work: [job([], { startDate, endDate: undefined })],
      });
    expect(find(at("2025-01"), "seniority")).toBeDefined();
    expect(find(at("2018-01"), "seniority")).toBeUndefined();
  });
  test("experienced without scope language", () => {
    const at = (h: string) => resume({ work: [job([h], { startDate: "2012-01" })] });
    expect(find(at("Wrote features for the billing service"), "scope-missing")).toBeDefined();
    expect(
      find(at("Led a team of 5 engineers on the billing service"), "scope-missing"),
    ).toBeUndefined();
  });
});

describe("writing", () => {
  const ids = (highlights: string[]) =>
    all(grade(resume({ work: [job(highlights)] }), US)).map((f) => f.id);
  const clean = [
    "Built the billing service in Go for 40 merchants",
    "Cut checkout latency 30% by caching sessions in Redis",
    "Led the move from Heroku to AWS with zero downtime",
  ];
  test("clean bullets fire none", () => {
    const got = ids(clean);
    for (const id of ["first-person", "repeated-verb", "bullet-length", "reading-level"])
      expect(got).not.toContain(id);
  });
  test("first person needs two uses", () => {
    expect(ids(["I built my own deploy tool for the billing team"])).toContain("first-person");
    expect(ids(["I built the deploy tool for the billing team"])).not.toContain("first-person");
  });
  test("same verb on three bullets", () => {
    expect(
      ids([
        "Built the billing service in Go for 40 merchants",
        "Built a Redis cache that cut checkout latency 30%",
        "Built the AWS migration plan with zero downtime",
      ]),
    ).toContain("repeated-verb");
  });
  test("too short or too long bullets", () => {
    expect(ids([...clean, "Fixed bugs"])).toContain("bullet-length");
    expect(ids([...clean, "word ".repeat(41).trim()])).toContain("bullet-length");
  });
  test("reading level shows from 50 words, worth nothing", () => {
    const long = [...clean, ...clean.map((b) => `${b} across every regional office`)];
    const f = all(grade(resume({ work: [job(long)] }), US)).find((x) => x.id === "reading-level");
    expect(f?.delta).toBe(0);
  });
});
