/**
 * @file tests/unit/lib/edit/edit.test.ts
 * @desc Resume editing helpers: date reading, automatic fixes, bullet hints, paths, contact validation and verb swaps.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { describe, expect, test } from "vitest";
import { readDate } from "@/lib/edit/dates";
import { echoOf } from "@/lib/edit/echo";
import { applyFixes, cleanText, getFix, previewFixes, tidyUrl, titleCase } from "@/lib/edit/fixes";
import { bulletHints } from "@/lib/edit/hints";
import { describePath, isUnder, parentPath } from "@/lib/edit/paths";
import { checkEmail, checkPhone, checkUrl } from "@/lib/edit/validate";
import { swapOpener } from "@/lib/edit/verbs";
import type { Resume } from "@/lib/resume/types";
import { getAt, mapStrings, setAt } from "@/lib/resume/walk";

/**
 * Run one automatic fix on a resume, optionally limited to some paths.
 * @param id - fix id
 * @param r - resume to fix
 * @param only - paths the fix may touch
 * @returns the fix result
 */
const run = (id: string, r: Resume, only?: string[]) => getFix(id)!.run(r, only);

describe("readDate", () => {
  test.each([
    ["Jan 2024", "2024-01"],
    ["January 2024", "2024-01"],
    ["Sept. 2021", "2021-09"],
    ["2024-01", "2024-01"],
    ["2024-1", "2024-01"],
    ["03/2022", "2022-03"],
    ["2022/03", "2022-03"],
    ["2024", "2024"],
    ["2024 March", "2024-03"],
    ["Mar '19", "2019-03"],
    ["2024-01-15", "2024-01-15"],
  ])("%s -> %s", (input, value) => {
    expect(readDate(input)).toEqual({ ok: true, value });
  });
  test("present and blank mean no date", () => {
    expect(readDate("Present")).toEqual({ ok: true, value: undefined });
    expect(readDate("  ")).toEqual({ ok: true, value: undefined });
  });
  test.each(["Summer 2024", "13/2024", "1/15/2024", "Janvember 2024", "24", "2024-13"])(
    "%s is rejected",
    (input) => {
      expect(readDate(input).ok).toBe(false);
    },
  );
});

describe("paths", () => {
  const r: Resume = { basics: { name: "J" }, work: [{ name: "A", highlights: ["x", "y"] }] };
  test("get and immutable set", () => {
    expect(getAt(r, "work[0].highlights[1]")).toBe("y");
    const next = setAt(r, "work[0].highlights[1]", "z");
    expect(getAt(next, "work[0].highlights[1]")).toBe("z");
    expect(r.work![0].highlights![1]).toBe("y");
    expect(setAt(r, "work[0].name", undefined).work![0]).toEqual({ highlights: ["x", "y"] });
  });
  test("mapStrings keeps identity when nothing changes and skips meta", () => {
    const withMeta = { ...r, meta: { dokimasia: { emphasis: ["x"] } } };
    expect(mapStrings(withMeta, () => undefined)).toBe(withMeta);
    const seen: string[] = [];
    mapStrings(withMeta, (_, path) => void seen.push(path));
    expect(seen).toEqual([
      "basics.name",
      "work[0].name",
      "work[0].highlights[0]",
      "work[0].highlights[1]",
    ]);
  });
});

describe("fixes", () => {
  test("dates: normalised, 'present' removed, unreadable left alone", () => {
    const { resume, changes } = run("normalise-dates", {
      basics: {},
      work: [
        { startDate: "Jan 2022", endDate: "Present" },
        { startDate: "sometime", endDate: "2023-05" },
      ],
    });
    expect(resume.work).toEqual([
      { startDate: "2022-01" },
      { startDate: "sometime", endDate: "2023-05" },
    ]);
    expect(changes.map((c) => c.path)).toEqual(["work[0].startDate", "work[0].endDate"]);
  });
  test("tech casing in skills and prose, nothing else", () => {
    const { resume } = run("tech-casing", {
      basics: { name: "javascript fan" },
      skills: [{ name: "languages", keywords: ["javascript", "Python", "golang"] }],
      work: [{ highlights: ["Moved the api from Mongodb to postgresql"] }],
    });
    expect(resume.skills![0]).toEqual({
      name: "languages",
      keywords: ["JavaScript", "Python", "golang"],
    });
    expect(resume.work![0].highlights![0]).toBe("Moved the api from MongoDB to PostgreSQL");
    expect(resume.basics.name).toBe("javascript fan");
  });
  test("bullet periods follow the majority", () => {
    const most = run("bullet-periods", {
      basics: {},
      work: [{ highlights: ["Built it.", "Shipped it.", "Ran it"] }],
    });
    expect(most.resume.work![0].highlights).toEqual(["Built it.", "Shipped it.", "Ran it."]);
    const few = run("bullet-periods", {
      basics: {},
      work: [{ highlights: ["Built it.", "Shipped it", "Ran it", "Used Node.js etc..."] }],
    });
    expect(few.resume.work![0].highlights).toEqual([
      "Built it",
      "Shipped it",
      "Ran it",
      "Used Node.js etc...",
    ]);
  });
  test("leading pronoun dropped, others kept", () => {
    const { resume } = run("strip-pronouns", {
      basics: { summary: "I build APIs." },
      work: [
        { highlights: ["I built the API", "Built what I was asked to", "IBM partner integration"] },
      ],
    });
    expect(resume.work![0].highlights).toEqual([
      "Built the API",
      "Built what I was asked to",
      "IBM partner integration",
    ]);
    expect(resume.basics.summary).toBe("I build APIs.");
  });
  test("clean text", () => {
    expect(cleanText("  pro​file  ofﬁce “quoted” it’s done ")).toBe(
      'profile office "quoted" it\'s done',
    );
    expect(cleanText("Cut costs – by 10%")).toBe("Cut costs – by 10%");
  });
  test("urls", () => {
    expect(tidyUrl("http://Example.com/")).toBe("https://example.com");
    expect(tidyUrl(" github.com/Jane ")).toBe("https://github.com/Jane");
    expect(tidyUrl("https://example.com/post?utm_source=x&id=2")).toBe(
      "https://example.com/post?id=2",
    );
    expect(tidyUrl("link here")).toBeUndefined();
    const { resume } = run("tidy-urls", {
      basics: { url: "http://janedoe.dev", summary: "see http://janedoe.dev" },
    });
    expect(resume.basics).toEqual({
      url: "https://janedoe.dev",
      summary: "see http://janedoe.dev",
    });
  });
  test("sort newest first, current roles on top, undated lists untouched", () => {
    const a = { name: "A", startDate: "2018-01", endDate: "2020-01" };
    const b = { name: "B", startDate: "2020-02", endDate: "2023-01" };
    const c = { name: "C", startDate: "2019-01" };
    expect(run("sort-chronological", { basics: {}, work: [a, b, c] }).resume.work).toEqual([
      c,
      b,
      a,
    ]);
    const undated = { basics: {}, work: [a, { name: "D" }, b] };
    expect(run("sort-chronological", undated).resume).toBe(undated);
  });
  test("dedupe skills across groups and links against the website", () => {
    const skills = run("dedupe-skills", {
      basics: {},
      skills: [{ keywords: ["Go", "Python"] }, { keywords: ["python", "Rust", "go "] }],
    });
    expect(skills.resume.skills).toEqual([{ keywords: ["Go", "Python"] }, { keywords: ["Rust"] }]);
    const links = run("dedupe-links", {
      basics: {
        url: "https://janedoe.dev",
        profiles: [{ url: "janedoe.dev/" }, { url: "https://github.com/janedoe" }],
      },
    });
    expect(links.resume.basics.profiles).toEqual([{ url: "https://github.com/janedoe" }]);
  });
  test("title case only when titles are mixed", () => {
    expect(titleCase("senior iOS engineer of platform")).toBe("Senior iOS Engineer of Platform");
    const mixed = run("title-case", {
      basics: {},
      work: [{ position: "Software Engineer" }, { position: "data engineer" }],
    });
    expect(mixed.resume.work![1].position).toBe("Data Engineer");
    const lower: Resume = {
      basics: {},
      work: [{ position: "software engineer" }, { position: "data engineer" }],
    };
    expect(run("title-case", lower).resume).toBe(lower);
  });
  test("experience first reorders sections and is not part of fix all", () => {
    const r: Resume = {
      basics: {},
      meta: { dokimasia: { sectionOrder: ["education", "skills", "work"] } },
    };
    expect(run("experience-first", r).resume.meta!.dokimasia!.sectionOrder!.slice(0, 3)).toEqual([
      "work",
      "education",
      "skills",
    ]);
    expect(previewFixes(r)).toEqual([]);
  });
  test("a fix can be limited to the paths of one finding", () => {
    const r: Resume = { basics: {}, work: [{ startDate: "Jan 2022" }, { startDate: "Feb 2020" }] };
    expect(applyFixes(r, ["normalise-dates"], ["work[1].startDate"]).resume.work).toEqual([
      { startDate: "Jan 2022" },
      { startDate: "2020-02" },
    ]);
  });
  test("preview lists each change and applying everything leaves nothing to fix", () => {
    const r: Resume = {
      basics: { url: "http://janedoe.dev" },
      work: [
        {
          name: "A",
          position: "engineer",
          startDate: "Jan 2018",
          endDate: "Dec 2019",
          highlights: ["I built the  api in javascript."],
        },
        {
          name: "B",
          position: "Senior Engineer",
          startDate: "2020-01",
          highlights: ["Led a team", "Shipped it"],
        },
      ],
      skills: [{ keywords: ["Go", "go"] }],
    };
    const preview = previewFixes(r);
    expect(preview.map((p) => p.fix.id)).toEqual([
      "clean-text",
      "normalise-dates",
      "tidy-urls",
      "tech-casing",
      "strip-pronouns",
      "bullet-periods",
      "title-case",
      "sort-chronological",
      "dedupe-skills",
    ]);
    const fixed = applyFixes(
      r,
      preview.map((p) => p.fix.id),
    ).resume;
    expect(fixed.work![1].highlights).toEqual(["Built the api in JavaScript"]);
    expect(fixed.work!.map((w) => w.name)).toEqual(["B", "A"]);
    expect(previewFixes(fixed)).toEqual([]);
    expect(r.work![0].startDate).toBe("Jan 2018");
  });
});

describe("hints and checks", () => {
  test("bullet hints", () => {
    const good = bulletHints("Cut API latency 40% by adding Redis caching");
    expect(good).toMatchObject({
      words: 8,
      metric: true,
      method: true,
      verb: "cut",
      strong: true,
      problems: [],
    });
    const weak = bulletHints("Responsible for the billing service");
    expect(weak.weak).toBe("Responsible for");
    expect(weak.problems).toEqual([
      { key: "editor.hints.short", values: { n: 6 } },
      { key: "editor.hints.weak", values: { word: "responsible for" } },
    ]);
    expect(bulletHints("Developing the internal tools for support").problems).toContainEqual({
      key: "editor.hints.gerund",
    });
    expect(
      bulletHints("Developing the internal tools for support", { current: true }).problems,
    ).toEqual([]);
  });
  test("swap the opener", () => {
    expect(swapOpener("Responsible for managing the billing service", "Led")).toBe(
      "Led managing the billing service",
    );
    expect(swapOpener("Built the billing service", "Led")).toBe("Built the billing service");
  });
  test("field checks stay quiet on empty and valid values", () => {
    expect(checkEmail("")).toBeUndefined();
    expect(checkEmail("jane@example.dev")).toBeUndefined();
    expect(checkEmail("jane@example")).toBeDefined();
    expect(checkUrl("github.com/jane")).toBeUndefined();
    expect(checkUrl("http://jane.dev")).toEqual({ key: "editor.checks.http" });
    expect(checkUrl("jane dot dev")).toBeDefined();
    expect(checkPhone("+1 (555) 010-0199")).toBeUndefined();
    expect(checkPhone("12345")).toBeDefined();
  });
});

describe("paths for people and for jumps", () => {
  test("describePath counts from one and skips meta", () => {
    expect(describePath("work[1].highlights[2]")).toBe("experience 2, bullet 3");
    expect(describePath("work[0].engagements[1].startDate")).toBe("experience 1, client 2, start");
    expect(describePath("meta.dokimasia.sectionOrder")).toBe("section order");
  });
  test("parentPath walks up one level at a time to the root", () => {
    const seen: string[] = [];
    for (let p = "work[0].engagements[1].highlights[2]"; p; p = parentPath(p)) seen.push(p);
    expect(seen).toEqual([
      "work[0].engagements[1].highlights[2]",
      "work[0].engagements[1].highlights",
      "work[0].engagements[1]",
      "work[0].engagements",
      "work[0]",
      "work",
    ]);
  });
  test("isUnder does not match a longer sibling name", () => {
    expect(isUnder("work[1].url", "work[1]")).toBe(true);
    expect(isUnder("work[10]", "work[1]")).toBe(false);
    expect(isUnder("workshop", "work")).toBe(false);
  });
});

describe("echoOf", () => {
  const a: Resume = { basics: { name: "A" } };
  const b: Resume = { basics: { name: "AB" } };
  test("a cleaned copy of a sent edit is still that edit", () => {
    expect(echoOf([a, b], structuredClone(a))).toBe(0);
    expect(echoOf([a, b], { basics: { name: "AB", email: undefined } })).toBe(1);
  });
  test("the latest matching edit wins", () => {
    expect(echoOf([a, b, structuredClone(a)], a)).toBe(2);
  });
  test("a resume the editor never sent is not an echo", () => {
    expect(echoOf([a, b], { basics: { name: "Someone Else" } })).toBe(-1);
    expect(echoOf([], a)).toBe(-1);
  });
});

test("bullet hints in another language skip the English grammar and word hints", () => {
  const en = bulletHints("Was being managed by the team using the tool");
  const es = bulletHints("Was being managed by the team using the tool", { language: "es" });
  expect(en.problems.length).toBeGreaterThan(0);
  expect(es.problems).toEqual([]);
});
