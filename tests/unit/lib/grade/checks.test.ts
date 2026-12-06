/**
 * @file tests/unit/lib/grade/checks.test.ts
 * @desc Individual grading checks: casing, impact scores, implausible claims and the findings each rule raises.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { describe, expect, test } from "vitest";
import { grade } from "@/lib/grade";
import { canonicalSkill, casingHits } from "@/lib/grade/casing";
import { readScore } from "@/lib/grade/rules/impact";
import { implausible } from "@/lib/grade/rules/larp";
import type { Finding, GradeOptions, GradeResult } from "@/lib/grade/types";
import type { Resume, Work } from "@/lib/resume/types";

const US: GradeOptions = { region: "us", docType: "resume", now: 2026, today: "2026-06" };

/**
 * Build a work entry at a made-up company with the given bullets.
 * @param highlights - the bullets
 * @param extra - fields that override the defaults
 * @returns a Work entry
 */
const job = (highlights: string[], extra: Partial<Work> = {}): Work => ({
  name: "Acme",
  position: "Engineer",
  startDate: "2022-01",
  endDate: "2024-01",
  highlights,
  ...extra,
});
/**
 * Build a minimal resume with only a name and email.
 * @param extra - fields merged over the defaults
 * @returns a Resume
 */
const resume = (extra: Partial<Resume> = {}): Resume => ({
  basics: { name: "Jane", email: "jane@gmail.com" },
  ...extra,
});
/**
 * Collect every finding from each score and the flags of a grade result.
 * @param r - grade result
 * @returns all findings in one list
 */
const all = (r: GradeResult): Finding[] =>
  [r.ats, r.professionalism, r.personality, r.hirability, r.larp]
    .flatMap((s) => s?.findings ?? [])
    .concat(r.flags);
/**
 * Grade a resume and return the finding with the given id, if any.
 * @param r - resume to grade
 * @param id - finding id to look for
 * @param o - grade options, US by default
 * @returns the matching finding or undefined
 */
const find = (r: Resume, id: string, o: GradeOptions = US) =>
  all(grade(r, o)).find((f) => f.id === id);

describe("dates", () => {
  test("unreadable date is flagged with its path and a fix", () => {
    const f = find(resume({ work: [job([], { startDate: "Jan 2022" })] }), "date-format");
    expect(f?.paths).toEqual(["work[0].startDate"]);
    expect(f?.fix).toBe("normalise-dates");
    expect(find(resume({ work: [job([])] }), "date-format")).toBeUndefined();
  });
  test("end before start", () => {
    expect(
      find(resume({ work: [job([], { startDate: "2024-05", endDate: "2023-01" })] }), "date-order")
        ?.path,
    ).toBe("work[0].endDate");
    expect(
      find(resume({ work: [job([], { startDate: "2023", endDate: "2023" })] }), "date-order"),
    ).toBeUndefined();
  });
  test("future start, unless marked incoming", () => {
    expect(
      find(
        resume({ work: [job([], { startDate: "2027-06", endDate: undefined })] }),
        "date-future",
      ),
    ).toBeDefined();
    expect(
      find(
        resume({
          work: [
            job([], { position: "Incoming Engineer", startDate: "2027-06", endDate: undefined }),
          ],
        }),
        "date-future",
      ),
    ).toBeUndefined();
    expect(
      find(
        resume({ work: [job([], { startDate: "2026-05", endDate: undefined })] }),
        "date-future",
      ),
    ).toBeUndefined();
  });
  test("order: oldest first is flagged, sorted by end or by start is not", () => {
    const old = job([], { name: "Old", startDate: "2018-01", endDate: "2020-01" });
    const mid = job([], { name: "Mid", startDate: "2020-02", endDate: "2023-01" });
    const now = job([], { name: "Now", startDate: "2019-06", endDate: undefined });
    expect(find(resume({ work: [old, mid] }), "chronology")?.fix).toBe("sort-chronological");
    expect(find(resume({ work: [mid, old] }), "chronology")).toBeUndefined();
    // A long-running current role may sit first (by end) or between the others (by start).
    expect(find(resume({ work: [now, mid, old] }), "chronology")).toBeUndefined();
    expect(find(resume({ work: [mid, now, old] }), "chronology")).toBeUndefined();
  });
  test("overlap flags two main roles, not a side role", () => {
    const a = job([], { name: "A", startDate: "2020-01", endDate: "2022-01" });
    expect(
      find(
        resume({ work: [job([], { name: "B", startDate: "2021-01", endDate: "2023-01" }), a] }),
        "overlap",
      )?.delta,
    ).toBe(0);
    expect(
      find(
        resume({
          work: [
            job([], {
              name: "B",
              position: "Freelance Developer",
              startDate: "2021-01",
              endDate: "2023-01",
            }),
            a,
          ],
        }),
        "overlap",
      ),
    ).toBeUndefined();
  });
  test("three open-ended roles", () => {
    const open = (name: string) => job([], { name, endDate: undefined });
    expect(
      find(resume({ work: [open("A"), open("B"), open("C")] }), "multi-present"),
    ).toBeDefined();
    expect(find(resume({ work: [open("A"), open("B")] }), "multi-present")).toBeUndefined();
  });
  test("a gap covered by a degree is not a gap", () => {
    const work = [
      job([], { name: "B", startDate: "2023-01", endDate: "2024-01" }),
      job([], { name: "A", startDate: "2018-01", endDate: "2020-01" }),
    ];
    expect(find(resume({ work }), "gap")).toBeDefined();
    expect(
      find(
        resume({
          work,
          education: [
            { institution: "State University", startDate: "2020-02", endDate: "2022-12" },
          ],
        }),
        "gap",
      ),
    ).toBeUndefined();
  });
  test("impossible years", () => {
    expect(find(resume({ work: [job([], { startDate: "1902-01" })] }), "timeline")).toBeDefined();
    expect(
      find(
        resume({
          education: [
            { institution: "X University", studyType: "BSc", startDate: "2005", endDate: "2019" },
          ],
        }),
        "timeline",
      ),
    ).toBeDefined();
    expect(
      find(
        resume({
          education: [
            { institution: "X University", studyType: "PhD", startDate: "2010", endDate: "2019" },
          ],
        }),
        "timeline",
      ),
    ).toBeUndefined();
  });
});

describe("contact", () => {
  const withBasics = (basics: Resume["basics"]) =>
    resume({ basics: { name: "Jane", email: "jane@gmail.com", ...basics } });
  test("email syntax", () => {
    expect(find(withBasics({ email: "jane@gmail" }), "email-syntax")?.path).toBe("basics.email");
    expect(
      find(withBasics({ email: "jane.doe+jobs@mail.example.co.uk" }), "email-syntax"),
    ).toBeUndefined();
  });
  test("school email costs points only after graduating", () => {
    const edu = [{ institution: "State University", startDate: "2012", endDate: "2016" }];
    expect(
      find(
        resume({
          basics: { email: "jane@state.edu" },
          education: edu,
          work: [job([], { startDate: "2016-06" })],
        }),
        "email-school",
      )?.delta,
    ).toBeLessThan(0);
    expect(
      find(
        resume({
          basics: { email: "jane@state.edu" },
          education: [{ institution: "State University", startDate: "2024", endDate: "2028" }],
        }),
        "email-school",
      )?.delta,
    ).toBe(0);
  });
  test("phone: too few digits, letters, and US length", () => {
    expect(find(withBasics({ phone: "555-0100" }), "phone-format")).toBeDefined();
    expect(find(withBasics({ phone: "(555) 010-0199" }), "phone-format")).toBeUndefined();
    expect(find(withBasics({ phone: "+44 20 7946 0958" }), "phone-format")).toBeUndefined();
    expect(find(withBasics({ phone: "call me maybe 12345678" }), "phone-format")).toBeDefined();
    expect(
      find(withBasics({ phone: "020 7946 0958" }), "phone-format", { ...US, region: "uk" }),
    ).toBeUndefined();
  });
  test("malformed, insecure and duplicate links", () => {
    expect(find(withBasics({ url: "janedoe dot com" }), "url-malformed")?.path).toBe("basics.url");
    expect(find(withBasics({ url: "janedoe.dev/work?x=1" }), "url-malformed")).toBeUndefined();
    expect(find(withBasics({ url: "http://janedoe.dev" }), "url-http")?.fix).toBe("tidy-urls");
    const dupe = withBasics({
      url: "https://janedoe.dev",
      profiles: [{ network: "Site", url: "janedoe.dev/" }],
    });
    expect(find(dupe, "duplicate-link")?.path).toBe("basics.profiles[0].url");
  });
  test("profile link shapes", () => {
    const linkedin = (url: string) => withBasics({ profiles: [{ network: "LinkedIn", url }] });
    expect(find(linkedin("https://linkedin.com/in/janedoe"), "profile-shape")).toBeUndefined();
    expect(
      find(linkedin("https://www.linkedin.com/profile/view?id=123"), "profile-shape"),
    ).toBeDefined();
    expect(
      find(linkedin("https://linkedin.com/in/jane-doe-1a2b3c4d5"), "linkedin-default"),
    ).toBeDefined();
    expect(
      find(
        withBasics({ profiles: [{ network: "GitHub", url: "https://github.com/" }] }),
        "profile-shape",
      ),
    ).toBeDefined();
  });
  test("street address costs points where personal data hurts, and is a note elsewhere", () => {
    const r = withBasics({ location: { address: "12 Elm Street, Springfield" } });
    expect(find(r, "street-address")?.delta).toBeLessThan(0);
    expect(find(r, "street-address", { ...US, region: "dach" })?.delta).toBe(0);
    expect(
      find(withBasics({ location: { address: "Springfield, IL" } }), "street-address"),
    ).toBeUndefined();
  });
});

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

describe("skills", () => {
  const skills = (...keywords: string[]) => resume({ skills: [{ name: "Tools", keywords }] });
  test("casing in the skills list and in bullets", () => {
    const f = find(skills("javascript", "Github", "Python"), "skill-casing");
    expect(f?.evidence).toBe("javascript -> JavaScript, Github -> GitHub");
    expect(f?.fix).toBe("tech-casing");
    expect(
      find(skills("JavaScript", "GitHub", "pandas", "Reverse engineering"), "skill-casing"),
    ).toBeUndefined();
    expect(casingHits("Moved the Typescript API to postgresql and Mongodb")).toEqual([
      { from: "Typescript", to: "TypeScript" },
      { from: "postgresql", to: "PostgreSQL" },
      { from: "Mongodb", to: "MongoDB" },
    ]);
  });
  test("casing leaves ordinary words, file names and shouted headings alone", () => {
    expect(
      casingHits(
        "Took a rest, then went to express interest in the spring; see main.css and JAVASCRIPT",
      ),
    ).toEqual([]);
    expect(canonicalSkill("go")).toBe("Go");
    expect(canonicalSkill("LATEX")).toBeUndefined();
  });
  test("self-rated levels", () => {
    expect(
      find(
        resume({
          skills: [
            { name: "Python", level: "Expert" },
            { name: "Go", level: "Advanced" },
          ],
        }),
        "skill-bars",
      ),
    ).toBeDefined();
    expect(find(skills("Python (Advanced)", "Go 4/5"), "skill-bars")).toBeDefined();
    expect(find(skills("Python", "Go"), "skill-bars")).toBeUndefined();
  });
  test("trivial and duplicate skills", () => {
    expect(find(skills("Microsoft Word", "Python", "Email"), "trivial-skill")?.evidence).toBe(
      "Microsoft Word, Email",
    );
    expect(find(skills("Python", "Go", "python"), "skill-duplicate")?.fix).toBe("dedupe-skills");
    expect(find(skills("Python", "Go"), "skill-duplicate")).toBeUndefined();
  });
  test("tool used in a bullet but not listed is a tip with no points", () => {
    const r = resume({
      work: [job(["Moved session storage to Redis and cut p95 latency by 30%"])],
      skills: [{ keywords: ["Python"] }],
    });
    const f = find(r, "missing-skill");
    expect(f?.evidence).toBe("Redis");
    expect(f?.delta).toBe(0);
  });
});

describe("structure and consistency", () => {
  test("education above experience counts once there is real work history", () => {
    const meta = { dokimasia: { sectionOrder: ["education", "work"] as ("education" | "work")[] } };
    const work = [
      job([], { startDate: "2023-01" }),
      job([], { name: "Globex", startDate: "2020-01", endDate: "2022-12" }),
    ];
    expect(find(resume({ work, meta }), "section-order")?.fix).toBe("experience-first");
    expect(
      find(
        resume({ work, meta: { dokimasia: { sectionOrder: ["work", "education"] } } }),
        "section-order",
      ),
    ).toBeUndefined();
    expect(
      find(
        resume({
          work,
          meta,
          education: [{ institution: "State University", startDate: "2024", endDate: "2028" }],
        }),
        "section-order",
      ),
    ).toBeUndefined();
  });
  test("word count stands in for pages when there is no PDF", () => {
    const long = Array.from({ length: 5 }, () =>
      Array.from({ length: 150 }, () => "word").join(" "),
    );
    expect(
      find(resume({ work: [job(long, { startDate: "2023-01" })] }), "length-words"),
    ).toBeDefined();
    expect(find(resume({ work: [job(["Built things"])] }), "thin")).toBeDefined();
  });
  test("empty entries are scored from JSON and only noted from a PDF", () => {
    const r = resume({ work: [{ startDate: "2022-01" }] });
    expect(find(r, "empty-entry")?.delta).toBeLessThan(0);
    expect(
      find(r, "empty-entry", {
        ...US,
        layout: {
          pages: 1,
          columns: false,
          contactInMargin: false,
          imageOnly: false,
          hasPhoto: false,
        },
      })?.delta,
    ).toBe(0);
  });
  test("project with no stack named", () => {
    expect(
      find(
        resume({
          projects: [
            {
              name: "Budget tracker",
              description: "A tool that tracks monthly spending for families",
            },
          ],
        }),
        "project-no-tech",
      ),
    ).toBeDefined();
    expect(
      find(
        resume({
          projects: [
            { name: "Budget tracker", description: "A React app that tracks monthly spending" },
          ],
        }),
        "project-no-tech",
      ),
    ).toBeUndefined();
    expect(
      find(
        resume({
          projects: [
            {
              name: "Budget tracker",
              keywords: ["Elm"],
              description: "Tracks monthly spending for families",
            },
          ],
        }),
        "project-no-tech",
      ),
    ).toBeUndefined();
  });
  test("high school next to a degree", () => {
    const uni = { institution: "State University", studyType: "BSc" };
    expect(
      find(resume({ education: [uni, { institution: "Springfield High School" }] }), "high-school")
        ?.path,
    ).toBe("education[1]");
    expect(
      find(resume({ education: [{ institution: "Springfield High School" }] }), "high-school"),
    ).toBeUndefined();
  });
  test("grades on several scales", () => {
    expect(readScore("3.2")?.strong).toBe(false);
    expect(readScore("3.8/4.0")?.strong).toBe(true);
    expect(readScore("8.1/10")?.strong).toBe(true);
    expect(readScore("6.9 / 10")?.strong).toBe(false);
    expect(readScore("First Class Honours")?.strong).toBe(true);
    expect(readScore("2:2")?.strong).toBe(false);
    expect(readScore("82%")?.strong).toBe(true);
    expect(readScore("Dean's list")).toBeUndefined();
  });
  test("mixed title capitalisation, but not an all-lowercase style", () => {
    const mixed = [
      job([], { position: "Software Engineer" }),
      job([], { position: "software engineer", name: "Globex" }),
    ];
    expect(find(resume({ work: mixed }), "title-case")?.paths).toEqual(["work[1].position"]);
    expect(
      find(
        resume({ work: mixed.map((w) => ({ ...w, position: "software engineer" })) }),
        "title-case",
      ),
    ).toBeUndefined();
    expect(
      find(
        resume({
          work: [
            job([], { position: "VP of Engineering" }),
            job([], { position: "iOS Developer", name: "Globex" }),
          ],
        }),
        "title-case",
      ),
    ).toBeUndefined();
  });
  test("mixed location formats", () => {
    const at = (location: string, name: string) => job([], { location, name });
    expect(
      find(
        resume({
          work: [at("Austin, TX", "A"), at("Seattle, Washington", "B"), at("Denver, CO", "C")],
        }),
        "location-format",
      )?.evidence,
    ).toBe("Seattle, Washington");
    expect(
      find(resume({ work: [at("Austin, TX", "A"), at("Remote", "B")] }), "location-format"),
    ).toBeUndefined();
  });
  test("hidden characters", () => {
    const f = find(
      resume({ work: [job(["Built the pro​file page and the ofﬁce map"])] }),
      "odd-chars",
    );
    expect(f?.evidence).toBe("zero-width character, ligature");
    expect(f?.fix).toBe("clean-text");
  });
});

describe("honesty", () => {
  test("impossible and unbelievable figures", () => {
    expect(implausible("Reduced page load time by 150%")).toBeDefined();
    expect(implausible("Grew signups 2,000% in a year")).toBeDefined();
    expect(implausible("Made the importer 500x faster")).toBeDefined();
    expect(implausible("Reduced page load time by 45% and raised conversion 12%")).toBeUndefined();
    expect(implausible("Increased coverage to 100% across 40 services")).toBeUndefined();
  });
  test("an impossible figure is scored once, not also as a missing baseline", () => {
    const r = grade(
      resume({ work: [job(["Reduced page load time by 150% for the dashboard"])] }),
      US,
    );
    expect(r.larp.findings.map((f) => f.id)).toContain("implausible-metric");
    expect(r.larp.findings.map((f) => f.id)).not.toContain("no-baseline");
  });
  test("the same percentage in three bullets", () => {
    const bullets = [
      "Cut build time by 30% with caching",
      "Raised test coverage by 30% in a quarter",
      "Reduced error rate by 30% after the rewrite",
    ];
    expect(find(resume({ work: [job(bullets)] }), "metric-reused")?.evidence).toBe(
      "30% in 3 bullets",
    );
    expect(find(resume({ work: [job(bullets.slice(0, 2))] }), "metric-reused")).toBeUndefined();
  });
});

describe("ats", () => {
  const layout = {
    pages: 1,
    columns: false,
    contactInMargin: false,
    imageOnly: false,
    hasPhoto: false,
  };
  test("icon glyphs and unknown headings come from layout facts", () => {
    const r = grade(resume(), {
      ...US,
      layout: { ...layout, glyphs: 4, oddHeadings: ["My Journey"] },
    });
    expect(r.ats!.findings.map((f) => f.id)).toEqual(
      expect.arrayContaining(["icon-glyphs", "odd-heading"]),
    );
    expect(grade(resume(), { ...US, layout }).ats!.findings.map((f) => f.id)).not.toContain(
      "odd-heading",
    );
  });
});

describe("balance", () => {
  // A clean, ordinary resume must not lose points to the mechanical checks.
  test("a tidy resume triggers none of the new penalties", () => {
    const r = grade(
      {
        basics: {
          name: "Jane Doe",
          label: "Backend Engineer",
          email: "jane@janedoe.dev",
          phone: "+1 555 010 0199",
          url: "https://janedoe.dev",
          location: { address: "Austin, TX" },
          profiles: [
            { network: "GitHub", url: "https://github.com/janedoe" },
            { network: "LinkedIn", url: "https://linkedin.com/in/janedoe" },
          ],
        },
        work: [
          job(
            [
              "Cut API latency by 40% in 3 months by adding Redis caching",
              "Led a team of 4 engineers through the move to PostgreSQL",
              "Built a Go service that handles 2M requests per day",
            ],
            {
              position: "Senior Engineer",
              startDate: "2022-02",
              endDate: undefined,
              location: "Austin, TX",
            },
          ),
          job(
            [
              "Shipped the billing rewrite in Python for 300 customers",
              "Wrote the on-call runbook used by 3 teams",
              "Reduced deploy time from 30 minutes to 5 with Docker",
            ],
            { name: "Globex", startDate: "2018-06", endDate: "2022-01", location: "Denver, CO" },
          ),
        ],
        education: [
          {
            institution: "State University",
            studyType: "BSc",
            area: "Computer Science",
            startDate: "2014",
            endDate: "2018",
          },
        ],
        skills: [
          { name: "Languages", keywords: ["Go", "Python", "SQL"] },
          { name: "Tools", keywords: ["Redis", "PostgreSQL", "Docker"] },
        ],
        meta: { dokimasia: { sectionOrder: ["work", "skills", "education"] } },
      },
      US,
    );
    const added = [
      "date-format",
      "date-order",
      "date-future",
      "chronology",
      "email-syntax",
      "phone-format",
      "url-malformed",
      "url-http",
      "profile-shape",
      "duplicate-link",
      "street-address",
      "gerund-opener",
      "bullets-few",
      "bullets-many",
      "trailing-period",
      "filler",
      "duplicate-bullet",
      "skill-bars",
      "trivial-skill",
      "skill-casing",
      "skill-duplicate",
      "section-order",
      "length-words",
      "thin",
      "empty-entry",
      "high-school",
      "title-case",
      "location-format",
      "odd-chars",
      "implausible-metric",
      "metric-reused",
      "overlap",
      "multi-present",
      "timeline",
      "gap",
    ];
    expect(
      all(r)
        .map((f) => f.id)
        .filter((id) => added.includes(id)),
    ).toEqual([]);
  });
});

describe("certs", () => {
  const cert = (name: string, date?: string, issuer = "CompTIA") => ({ name, issuer, date });
  test("lapsed cert is flagged; renewed, never-expiring or current ones aren't", () => {
    expect(
      find(resume({ certificates: [cert("CompTIA Security+", "2021-03")] }), "cert-expired")?.paths,
    ).toEqual(["certificates[0]"]);
    expect(
      find(
        resume({ certificates: [cert("CompTIA Security+", "2021-03 (renewed 2024)")] }),
        "cert-expired",
      ),
    ).toBeUndefined();
    expect(
      find(resume({ certificates: [cert("CompTIA Security+", "2024-03")] }), "cert-expired"),
    ).toBeUndefined();
    expect(
      find(
        resume({ certificates: [cert("Certified Internal Auditor", "2015", "IIA")] }),
        "cert-expired",
      ),
    ).toBeUndefined();
  });
  test("missing issuer or date", () => {
    expect(
      find(resume({ certificates: [{ name: "CompTIA Security+" }] }), "cert-undated"),
    ).toBeDefined();
    expect(
      find(resume({ certificates: [cert("CompTIA Security+", "2025-01")] }), "cert-undated"),
    ).toBeUndefined();
  });
  test("in progress needs a date", () => {
    expect(
      find(resume({ certificates: [{ name: "CKA (in progress)" }] }), "cert-in-progress"),
    ).toBeDefined();
    expect(
      find(
        resume({ certificates: [{ name: "CKA (in progress)", date: "2027-02" }] }),
        "cert-in-progress",
      ),
    ).toBeUndefined();
    expect(
      find(resume({ certificates: [{ name: "CKA (in progress)" }] }), "cert-undated"),
    ).toBeUndefined();
  });
  test("required cert low on an early-career resume", () => {
    const r = resume({
      work: [job(["Ran the help desk"])],
      education: [{ institution: "MSJC" }],
      skills: [{ name: "Linux" }],
      certificates: [cert("CompTIA Security+", "2025-01")],
    });
    const early = { ...US, stage: "early" as const };
    expect(find(r, "cert-buried", early)).toBeDefined();
    expect(
      find(
        { ...r, meta: { dokimasia: { sectionOrder: ["certificates", "work"] } } },
        "cert-buried",
        early,
      ),
    ).toBeUndefined();
    expect(find(r, "cert-buried", { ...US, stage: "experienced" })).toBeUndefined();
  });
});

describe("parsing and spelling fixes (Dec 2026)", () => {
  test("a UK national number on a US resume gets +44 advice; abroad it passes", () => {
    const r = resume({ basics: { name: "Jane", phone: "07700 900482" } });
    expect(find(r, "phone-format")?.message).toContain("+44 7700 900482");
    expect(find(r, "phone-format", { ...US, region: "uk" })).toBeUndefined();
  });
  test("the other English spelling is not a typo; a real typo still is", () => {
    const dict = new Set(["taught", "math", "specializing", "students"]);
    const spell = (w: string) => dict.has(w);
    expect(
      find(resume({ work: [job(["taught maths to specialising students"])] }), "typo", {
        ...US,
        spell,
      }),
    ).toBeUndefined();
    expect(
      find(resume({ work: [job(["taught math to studnets"])] }), "typo", { ...US, spell })
        ?.evidence,
    ).toBe("studnets");
  });
});

describe("ats layout rules", () => {
  const layout = {
    pages: 1,
    columns: false,
    contactInMargin: false,
    imageOnly: false,
    hasPhoto: false,
  };
  const early = resume({ work: [job([], { startDate: "2024-01" })] });
  const atsIds = (o: Partial<typeof layout>, opts: Partial<GradeOptions> = {}) =>
    grade(early, { ...US, ...opts, layout: { ...layout, ...o } }).ats!.findings.map((f) => f.id);
  test("pages penalty scales with each extra page; a US CV allows four", () => {
    const pages = (n: number) =>
      grade(early, { ...US, layout: { ...layout, pages: n } }).ats!.findings.find(
        (f) => f.id === "pages",
      );
    expect(pages(1)).toBeUndefined();
    expect(pages(3)?.delta).toBe(2 * pages(2)!.delta);
    expect(pages(2)!.delta).toBeLessThan(0);
    expect(atsIds({ pages: 3 }, { docType: "cv" })).not.toContain("pages");
  });
  test.each([
    ["columns", "columns"],
    ["hasPhoto", "photo"],
    ["skillGraphics", "skill-graphics"],
    ["contactInMargin", "contact-margin"],
  ] as const)("%s flag raises %s, and only then", (flag, id) => {
    expect(atsIds({ [flag]: true })).toContain(id);
    expect(atsIds({})).not.toContain(id);
  });
  test("missing sections are named; a full resume names none", () => {
    const missing = ["no-email", "no-work", "no-education", "no-skills"];
    const empty = grade({ basics: {} }, { ...US, layout }).ats!.findings.map((f) => f.id);
    expect(empty).toEqual(expect.arrayContaining(missing));
    const full = resume({
      work: [job(["Built the billing service in Go for 40 merchants"])],
      education: [{ institution: "State University", endDate: "2021" }],
      skills: [{ keywords: ["Go"] }],
    });
    const ids = grade(full, { ...US, layout }).ats!.findings.map((f) => f.id);
    for (const id of missing) expect(ids).not.toContain(id);
  });
});

describe("personal data", () => {
  const pro = (r: Resume, region: GradeOptions["region"] = "us") =>
    grade(r, { ...US, region }).professionalism.findings.find((f) => f.id === "personal-data");
  const dob = resume({ basics: { name: "Jo", summary: "Date of birth: 1 May 1990." } });
  test("costs points where it hurts, not in DACH", () => {
    expect(pro(dob)?.evidence).toBe("Date of birth");
    expect(pro(dob, "dach")).toBeUndefined();
  });
  test("'married' as a status fires, as a verb in prose does not", () => {
    expect(pro(resume({ basics: { name: "Jo", summary: "Status: Married" } }))).toBeDefined();
    expect(
      pro(resume({ work: [job(["Married two data sources into one nightly ETL job"])] })),
    ).toBeUndefined();
  });
});

describe("contact details", () => {
  const ids = (basics: Partial<Resume["basics"]>) =>
    grade(
      resume({ basics: { name: "Jo", email: "jo@gmail.com", ...basics } }),
      US,
    ).professionalism.findings.map((f) => f.id);
  test("placeholder link is flagged once, not also as malformed", () => {
    const got = ids({ url: "https://yourname.dev" });
    expect(got).toContain("placeholder-link");
    expect(got).not.toContain("url-malformed");
    expect(ids({ url: "https://jo.dev" })).not.toContain("placeholder-link");
  });
  test("legacy provider vs free provider vs own domain", () => {
    expect(ids({ email: "jo@hotmail.com" })).toContain("email-legacy");
    expect(ids({})).not.toContain("email-legacy");
    expect(ids({})).not.toContain("email-own-domain");
    expect(ids({ email: "jo@jo.dev" })).toContain("email-own-domain");
  });
  test("missing email and phone presence", () => {
    expect(ids({ email: undefined })).toContain("email-missing");
    expect(ids({ phone: "+1 555 010 0199" })).toContain("phone");
    expect(ids({})).not.toContain("phone");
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

describe("larp skills", () => {
  const larp = (skills: Resume["skills"]) =>
    grade(resume({ skills }), US).larp.findings.map((f) => f.id);
  const ids4 = ["expert-everything", "skill-count", "scattered", "soft-heavy"];
  test("a normal skills list fires none", () => {
    const got = larp([{ keywords: ["TypeScript", "React", "Node.js", "SQL"] }]);
    for (const id of ids4) expect(got).not.toContain(id);
  });
  test("expert on five skills, not four", () => {
    const rated = (n: number) =>
      Array.from({ length: n }, (_, i) => ({ name: `Skill${i}`, level: "Expert" }));
    expect(larp(rated(5))).toContain("expert-everything");
    expect(larp(rated(4))).not.toContain("expert-everything");
  });
  test("thirty skills, not ten", () => {
    const n = (k: number) => [{ keywords: Array.from({ length: k }, (_, i) => `Skill${i}`) }];
    expect(larp(n(30))).toContain("skill-count");
    expect(larp(n(10))).not.toContain("skill-count");
  });
  test("five unrelated specialties", () => {
    expect(larp([{ keywords: ["React", "Node.js", "SQL", "TensorFlow", "OAuth"] }])).toContain(
      "scattered",
    );
  });
  test("more soft than hard skills", () => {
    const soft = ["Communication", "Teamwork", "Leadership", "Creativity", "Adaptability"];
    expect(larp([{ keywords: [...soft, "TypeScript"] }])).toContain("soft-heavy");
    expect(
      larp([{ keywords: [...soft, "TypeScript", "Go", "SQL", "React", "Docker"] }]),
    ).not.toContain("soft-heavy");
  });
});

describe("summary on a CV", () => {
  const cv = { ...US, docType: "cv" as const };
  const ids = (summary?: string) =>
    grade(resume({ basics: { name: "Jo", summary } }), cv).personality.findings.map((f) => f.id);
  test("missing, objective, buzzwords; a concrete summary fires none", () => {
    expect(ids()).toContain("summary-missing");
    expect(ids("Seeking a challenging position where I can grow.")).toContain("objective");
    expect(ids("Passionate, results-driven and dynamic engineer.")).toContain("summary-buzz");
    const good = ids("Builds payment APIs in Go for 40 merchants at Acme.");
    for (const id of ["summary-missing", "objective", "summary-buzz"])
      expect(good).not.toContain(id);
  });
});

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
