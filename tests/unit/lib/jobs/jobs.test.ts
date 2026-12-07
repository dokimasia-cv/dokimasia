/**
 * @file tests/unit/lib/jobs/jobs.test.ts
 * @desc Job description parsing: requirement extraction, HTML to text and grading against a posting.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { describe, expect, test } from "vitest";
import { english } from "@/i18n/english";
import { grade } from "@/lib/grade";
import { extractRequirements, htmlToText } from "@/lib/jobs/extract";
import type { Resume } from "@/lib/resume/types";

const JD = `About us
We build things.
What you'll need
- 3+ years building web apps with React and TypeScript
- Experience with PostgreSQL
Nice to have
- Go or Kubernetes experience
Benefits
- Free Rust lunch`;

describe("extractRequirements", () => {
  const req = extractRequirements("Senior Frontend Engineer", JD);
  test("required vs preferred skills by heading", () => {
    expect(req.required).toEqual(expect.arrayContaining(["React", "TypeScript", "PostgreSQL"]));
    expect(req.preferred).toEqual(expect.arrayContaining(["Go", "Kubernetes"]));
  });
  test("ignores benefits text", () => {
    expect([...req.required, ...req.preferred]).not.toContain("Rust");
  });
  test("years and seniority", () => {
    expect(req.years).toBe(3);
    expect(req.seniority).toBe("senior");
  });
  test("lowercase 'go' in prose is not the language", () => {
    expect(
      extractRequirements("Engineer", "Requirements\n- Ready to go fast with Python").required,
    ).toEqual(["Python"]);
  });
});

test("htmlToText decodes Greenhouse double-escaped HTML", () => {
  expect(
    htmlToText(
      "&lt;p&gt;Hello&amp;nbsp;world&lt;/p&gt;&lt;ul&gt;&lt;li&gt;React&lt;/li&gt;&lt;/ul&gt;",
    ),
  ).toBe("Hello world\n- React");
});

describe("match score", () => {
  const job = {
    title: "Frontend Engineer",
    req: { required: ["React", "TypeScript", "PostgreSQL"], preferred: ["Go"], years: 3 },
  };
  const base = (highlights: string[], keywords: string[]): Resume => ({
    basics: {},
    work: [{ name: "Acme", position: "Engineer", startDate: "2021-01", highlights }],
    skills: [{ keywords }],
  });

  test("skills shown in experience beat skills only listed", () => {
    const shown = grade(
      base(
        ["Built the React and TypeScript app on PostgreSQL"],
        ["React", "TypeScript", "PostgreSQL"],
      ),
      { region: "us", docType: "resume", now: 2026, job },
    );
    const listed = grade(base(["Built the app"], ["React", "TypeScript", "PostgreSQL"]), {
      region: "us",
      docType: "resume",
      now: 2026,
      job,
    });
    expect(shown.match!.score).toBeGreaterThan(listed.match!.score);
  });

  test("a close relative earns partial credit, an AI coding tool earns little", () => {
    const ai = { title: "Engineer", req: { required: ["Node.js", "LLMs"], preferred: [] } };
    const opts = { region: "us" as const, docType: "resume" as const, now: 2026, job: ai };
    const node = grade(base(["Built the API on Node.js with the OpenAI API"], []), opts).match!
      .score;
    const bun = grade(base(["Built the API on Bun with the Anthropic API"], []), opts);
    const tool = grade(base(["Built the API on Bun, written with Claude Code"], []), opts).match!
      .score;
    expect(bun.match!.score).toBeLessThan(node);
    expect(english(bun.match!.findings[0].message)).toContain("Node.js (via Bun)");
    expect(tool).toBeLessThan(bun.match!.score);
    expect(
      english(grade(base(["Built the API in Spring"], []), opts).match!.findings[0].evidence ?? ""),
    ).toBe("missing: Node.js, LLMs");
  });

  test("company stack adds at most its weight, and no stack changes nothing", () => {
    const opts = { region: "us" as const, docType: "resume" as const, now: 2026 };
    const r = base(["Built the React app on Go, Kubernetes, Terraform, Rust and Kafka"], ["React"]);
    const plain = grade(r, { ...opts, job }).match!;
    const withStack = grade(r, {
      ...opts,
      job: {
        ...job,
        company: "Acme",
        stack: ["Go", "Kubernetes", "Terraform", "Rust", "Kafka", "Scala"],
      },
    }).match!;
    const stackPts = withStack.findings.find((x) => x.id === "company-stack")!.delta;
    expect(stackPts).toBeGreaterThan(0);
    expect(stackPts).toBeLessThanOrEqual(5);
    expect(grade(r, { ...opts, job: { ...job, stack: [] } }).match!.score).toBe(plain.score);
  });

  test("an on-site listing elsewhere gets an unscored location note", () => {
    const opts = { region: "us" as const, docType: "resume" as const, now: 2026 };
    const r = {
      ...base(["Built the React app"], ["React"]),
      basics: { name: "J", location: { city: "Austin", region: "TX" } },
    };
    const far = grade(r, {
      ...opts,
      job: { ...job, location: "New York, NY" },
    }).match!.findings.find((x) => x.id === "location");
    expect(far?.delta).toBe(0);
    expect(
      grade(r, { ...opts, job: { ...job, location: "Austin, TX" } }).match!.findings.some(
        (x) => x.id === "location",
      ),
    ).toBe(false);
    expect(
      grade(r, {
        ...opts,
        job: { ...job, location: "New York, NY", remote: true },
      }).match!.findings.some((x) => x.id === "location"),
    ).toBe(false);
  });

  test("missing required skills are named", () => {
    const r = grade(base(["Built the React app"], ["React"]), {
      region: "us",
      docType: "resume",
      now: 2026,
      job,
    });
    expect(english(r.match!.findings.find((x) => x.id === "required-skills")?.evidence ?? "")).toBe(
      "missing: TypeScript, PostgreSQL",
    );
  });

  test("no job, no match score", () => {
    expect(
      grade(base([], []), { region: "us", docType: "resume", now: 2026 }).match,
    ).toBeUndefined();
  });
});

test("htmlToText decodes each layer once and leaves no tags", () => {
  expect(htmlToText("a &amp;amp;lt;b&amp;gt; c")).toBe("a &lt;b> c");
  expect(htmlToText("<scr<script>ipt>x")).toBe("x");
});

describe("job files", () => {
  test("a JSON Resume job file maps its skills, level and place", async () => {
    const { parseJobFile, toJobFile } = await import("@/lib/jobs/job-file");
    const t = parseJobFile(
      JSON.stringify({
        title: "Backend Engineer",
        company: "Acme",
        experience: "Senior",
        remote: "Full",
        skills: [{ name: "Backend", keywords: ["Go", "PostgreSQL"] }],
        qualifications: ["5+ years of experience"],
      }),
    );
    expect(t.req.required).toEqual(expect.arrayContaining(["Go", "PostgreSQL"]));
    expect(t.req.seniority).toBe("senior");
    expect(t.remote).toBe(true);
    expect(parseJobFile(JSON.stringify(toJobFile(t))).req.required).toEqual(
      expect.arrayContaining(["Go", "PostgreSQL"]),
    );
  });

  test("bad job files are refused with a reason", async () => {
    const { parseJobFile, MAX_JOB_BYTES } = await import("@/lib/jobs/job-file");
    expect(() => parseJobFile("{")).toThrow("jobs.file.notJson");
    expect(() => parseJobFile("[]")).toThrow("jobs.file.notJob");
    expect(() => parseJobFile("{}")).toThrow("jobs.file.noTitle");
    expect(() => parseJobFile(" ".repeat(MAX_JOB_BYTES + 1))).toThrow("jobs.file.tooLarge");
    expect(
      parseJobFile(JSON.stringify({ title: "T", url: "javascript:alert(1)" })).url,
    ).toBeUndefined();
  });
});

describe("certs in job match", () => {
  const JD_CERT = `Requirements
- 2+ years in a SOC
- CompTIA Security+ required
- Splunk
Nice to have
- CISSP`;
  const req = extractRequirements("Security Analyst", JD_CERT);
  const job = { title: "Security Analyst", req };
  const base: Resume = {
    basics: { name: "A" },
    work: [
      {
        name: "X",
        position: "Analyst",
        startDate: "2022-01",
        highlights: ["Triaged alerts in Splunk"],
      },
    ],
  };
  const match = (r: Resume) =>
    grade(r, { region: "us", docType: "resume", now: 2026, today: "2026-12", job }).match!;

  test("reads required and preferred certs", () => {
    expect(req.certs).toEqual({ required: ["comptia-security-plus"], preferred: ["cissp"] });
  });
  test("a missing required cert is a flagged gap at the top", () => {
    const m = match(base);
    expect(m.findings[0].id).toBe("cert-required");
  });
  test("holding it, or an equivalent, closes the gap", () => {
    const own = match({ ...base, certificates: [{ name: "CompTIA Security+", date: "2024-01" }] });
    const alt = match({ ...base, certificates: [{ name: "CompTIA CySA+", date: "2024-01" }] });
    expect(own.findings.some((f) => f.id === "cert-required")).toBe(false);
    expect(alt.findings.some((f) => f.id === "cert-required")).toBe(false);
    expect(alt.findings.find((f) => f.id === "required-skills")?.message).toEqual(
      own.findings.find((f) => f.id === "required-skills")?.message,
    );
    expect(own.score).toBeGreaterThan(match(base).score);
  });
  test("a cert the listing doesn't name changes nothing", () => {
    expect(
      match({
        ...base,
        certificates: [{ name: "AWS Certified Cloud Practitioner", date: "2024-01" }],
      }).score,
    ).toBe(match(base).score);
  });
});
