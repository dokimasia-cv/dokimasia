/**
 * @file tests/unit/lib/grade/checks/findings.test.ts
 * @desc Findings raised when a section or detail is present or missing, and the rest of the rule set.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { describe, expect, test } from "vitest";
import { find, job, resume, US } from "./helpers";

describe("presence findings", () => {
  test("action-verbs needs 3+ bullets with 60% action openers", () => {
    const strong = [
      "Built a queue for 40 shops",
      "Shipped billing to 3 regions",
      "Led a team of 4",
    ];
    expect(find(resume({ work: [job(strong)] }), "action-verbs")).toBeDefined();
    expect(find(resume({ work: [job(strong.slice(0, 2))] }), "action-verbs")).toBeUndefined();
    const mostlyWeak = [strong[0], "Was on the billing team", "Helped with the queue"];
    expect(find(resume({ work: [job(mostlyWeak)] }), "action-verbs")).toBeUndefined();
  });
  test("label fires only with a headline", () => {
    expect(
      find(
        resume({ basics: { name: "Jane", email: "jane@gmail.com", label: "Backend Engineer" } }),
        "label",
      ),
    ).toBeDefined();
    expect(find(resume(), "label")).toBeUndefined();
  });
  test("live-links from a work or project url", () => {
    expect(
      find(resume({ work: [job([], { url: "https://acme.example" })] }), "live-links"),
    ).toBeDefined();
    expect(
      find(resume({ projects: [{ name: "Tool", url: "https://tool.example" }] }), "live-links"),
    ).toBeDefined();
    expect(
      find(resume({ work: [job([])], projects: [{ name: "Tool" }] }), "live-links"),
    ).toBeUndefined();
  });
  test("website fires only with basics.url", () => {
    expect(
      find(
        resume({ basics: { name: "Jane", email: "jane@gmail.com", url: "https://jane.example" } }),
        "website",
      ),
    ).toBeDefined();
    expect(find(resume(), "website")).toBeUndefined();
  });
  test("profiles-missing unless a GitHub/LinkedIn/GitLab profile exists", () => {
    expect(find(resume(), "profiles-missing")).toBeDefined();
    const other = {
      name: "Jane",
      email: "jane@gmail.com",
      profiles: [{ network: "Dribbble", url: "https://dribbble.com/jane" }],
    };
    expect(find(resume({ basics: other }), "profiles-missing")).toBeDefined();
    const gh = {
      name: "Jane",
      email: "jane@gmail.com",
      profiles: [{ network: "GitHub", url: "https://github.com/jane" }],
    };
    expect(find(resume({ basics: gh }), "profiles-missing")).toBeUndefined();
  });
  test("no-work-hire only when work is empty", () => {
    expect(find(resume(), "no-work-hire")).toBeDefined();
    expect(find(resume({ work: [] }), "no-work-hire")).toBeDefined();
    expect(find(resume({ work: [job([])] }), "no-work-hire")).toBeUndefined();
  });
  test("no-skills-section needs entries, no skills and no PDF layout", () => {
    expect(find(resume({ work: [job([])] }), "no-skills-section")).toBeDefined();
    expect(find(resume({ projects: [{ name: "Tool" }] }), "no-skills-section")).toBeDefined();
    expect(find(resume(), "no-skills-section")).toBeUndefined();
    expect(
      find(resume({ work: [job([])], skills: [{ name: "Go" }] }), "no-skills-section"),
    ).toBeUndefined();
    const layout = {
      pages: 1,
      columns: false,
      contactInMargin: false,
      imageOnly: false,
      hasPhoto: false,
    };
    expect(
      find(resume({ work: [job([])] }), "no-skills-section", { ...US, layout }),
    ).toBeUndefined();
  });
});

describe("remaining findings", () => {
  const b = (n: number) =>
    Array.from({ length: n }, (_, i) => `Built service ${i + 1} for 40 shops`);
  test("bullets-old: a 10+ year old role as long as the latest", () => {
    const latest = (n: number) => job(b(n), { startDate: "2020-01", endDate: undefined });
    const old = (n: number, endDate = "2015-01") =>
      job(b(n), { name: "Oldco", startDate: "2012-01", endDate });
    expect(find(resume({ work: [latest(4), old(4)] }), "bullets-old")?.paths).toEqual(["work[1]"]);
    expect(find(resume({ work: [latest(5), old(4)] }), "bullets-old")).toBeUndefined();
    expect(find(resume({ work: [latest(3), old(3)] }), "bullets-old")).toBeUndefined();
    expect(find(resume({ work: [latest(4), old(4, "2018-01")] }), "bullets-old")).toBeUndefined();
    // Over seven bullets is reported as bullets-many instead.
    expect(find(resume({ work: [latest(8), old(8)] }), "bullets-old")).toBeUndefined();
  });
  test("date-mixed: year-only work dates beside month dates", () => {
    const yearOnly = job([], { name: "B", startDate: "2019", endDate: "2020" });
    expect(find(resume({ work: [job([]), yearOnly] }), "date-mixed")).toBeDefined();
    expect(find(resume({ work: [job([])] }), "date-mixed")).toBeUndefined();
    expect(find(resume({ work: [yearOnly] }), "date-mixed")).toBeUndefined();
    // A year-only education date alone is not a work mix.
    expect(
      find(
        resume({ work: [job([])], education: [{ institution: "State U", endDate: "2020" }] }),
        "date-mixed",
      ),
    ).toBeUndefined();
  });
  test("hard-skills and soft-skills split by skill kind", () => {
    const hard = resume({ skills: [{ keywords: ["TypeScript", "Go"] }] });
    const soft = resume({ skills: [{ keywords: ["Communication", "Leadership"] }] });
    expect(find(hard, "hard-skills")).toBeDefined();
    expect(find(hard, "soft-skills")).toBeUndefined();
    expect(find(soft, "soft-skills")).toBeDefined();
    expect(find(soft, "hard-skills")).toBeUndefined();
    expect(find(resume(), "hard-skills")).toBeUndefined();
  });
  test("interests need a named entry", () => {
    expect(find(resume({ interests: [{ name: "Chess" }] }), "interests")).toBeDefined();
    expect(find(resume({ interests: [{ keywords: ["x"] }] }), "interests")).toBeUndefined();
    expect(find(resume(), "interests")).toBeUndefined();
  });
  test("projects need a name; links need a url on work or projects", () => {
    expect(find(resume({ projects: [{ name: "Tool" }] }), "projects")).toBeDefined();
    expect(find(resume({ projects: [{ url: "https://x.example" }] }), "projects")).toBeUndefined();
    expect(find(resume({ projects: [{ url: "https://x.example" }] }), "links")).toBeDefined();
    expect(
      find(resume({ work: [job([], { url: "https://acme.example" })] }), "links"),
    ).toBeDefined();
    expect(
      find(resume({ work: [job([])], projects: [{ name: "Tool" }] }), "links"),
    ).toBeUndefined();
  });
  test("profiles fires on GitHub/LinkedIn/GitLab, not other networks", () => {
    const with_ = (network: string) =>
      resume({
        basics: {
          name: "Jane",
          email: "jane@gmail.com",
          profiles: [{ network, url: `https://${network.toLowerCase()}.com/jane` }],
        },
      });
    expect(find(with_("LinkedIn"), "profiles")).toBeDefined();
    expect(find(with_("GitLab"), "profiles")).toBeDefined();
    expect(find(with_("Dribbble"), "profiles")).toBeUndefined();
  });
  test("no-education-section: entries, no education, not experienced, no layout", () => {
    expect(find(resume({ work: [job([])] }), "no-education-section")).toBeDefined();
    expect(find(resume(), "no-education-section")).toBeUndefined();
    expect(
      find(
        resume({ work: [job([])], education: [{ institution: "State U" }] }),
        "no-education-section",
      ),
    ).toBeUndefined();
    const veteran = job([], { startDate: "2010-01", endDate: undefined });
    expect(find(resume({ work: [veteran] }), "no-education-section")).toBeUndefined();
    const layout = {
      pages: 1,
      columns: false,
      contactInMargin: false,
      imageOnly: false,
      hasPhoto: false,
    };
    expect(
      find(resume({ work: [job([])] }), "no-education-section", { ...US, layout }),
    ).toBeUndefined();
  });
  test("summary-concrete: 3+ concrete tokens and at most one buzzword (CV)", () => {
    const cv = { ...US, docType: "cv" as const };
    const s = (summary: string) => resume({ basics: { name: "Jo", summary } });
    expect(
      find(s("Builds payment APIs in Go for 40 merchants at Acme."), "summary-concrete", cv),
    ).toBeDefined();
    expect(
      find(s("Friendly engineer who likes building things."), "summary-concrete", cv),
    ).toBeUndefined();
    expect(
      find(
        s("Passionate, results-driven, dynamic engineer: Go, Acme, 40 merchants."),
        "summary-concrete",
        cv,
      ),
    ).toBeUndefined();
  });
});
