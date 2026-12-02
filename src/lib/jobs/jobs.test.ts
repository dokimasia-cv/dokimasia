import { describe, expect, test } from "bun:test";
import { grade } from "../grade";
import type { Resume } from "../resume/types";
import { extractRequirements, htmlToText } from "./extract";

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
    expect(extractRequirements("Engineer", "Requirements\n- Ready to go fast with Python").required).toEqual(["Python"]);
  });
});

test("htmlToText decodes Greenhouse double-escaped HTML", () => {
  expect(htmlToText("&lt;p&gt;Hello&amp;nbsp;world&lt;/p&gt;&lt;ul&gt;&lt;li&gt;React&lt;/li&gt;&lt;/ul&gt;")).toBe("Hello world\n- React");
});

describe("match score", () => {
  const job = { title: "Frontend Engineer", req: { required: ["React", "TypeScript", "PostgreSQL"], preferred: ["Go"], years: 3 } };
  const base = (highlights: string[], keywords: string[]): Resume => ({
    basics: {},
    work: [{ name: "Acme", position: "Engineer", startDate: "2021-01", highlights }],
    skills: [{ keywords }],
  });

  test("skills shown in experience beat skills only listed", () => {
    const shown = grade(base(["Built the React and TypeScript app on PostgreSQL"], ["React", "TypeScript", "PostgreSQL"]), { region: "us", docType: "resume", now: 2026, job });
    const listed = grade(base(["Built the app"], ["React", "TypeScript", "PostgreSQL"]), { region: "us", docType: "resume", now: 2026, job });
    expect(shown.match!.score).toBeGreaterThan(listed.match!.score);
  });

  test("missing required skills are named", () => {
    const r = grade(base(["Built the React app"], ["React"]), { region: "us", docType: "resume", now: 2026, job });
    expect(r.match!.findings.find((x) => x.id === "required-skills")?.evidence).toBe("missing: TypeScript, PostgreSQL");
  });

  test("no job, no match score", () => {
    expect(grade(base([], []), { region: "us", docType: "resume", now: 2026 }).match).toBeUndefined();
  });
});

test("htmlToText decodes each layer once and leaves no tags", () => {
  expect(htmlToText("a &amp;amp;lt;b&amp;gt; c")).toBe("a &lt;b> c");
  expect(htmlToText("<scr<script>ipt>x")).toBe("x");
});
