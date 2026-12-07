/**
 * @file tests/unit/lib/grade/grade.test.ts
 * @desc Overall grading: rule list, score result and the findings a resume produces under US options.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { describe, expect, test } from "vitest";
import { grade, RULES } from "@/lib/grade";
import type { GradeOptions, LayoutFacts } from "@/lib/grade/types";
import type { Resume } from "@/lib/resume/types";

const US: GradeOptions = { region: "us", docType: "resume", now: 2026 };
const LAYOUT: LayoutFacts = {
  pages: 1,
  columns: false,
  contactInMargin: false,
  imageOnly: false,
  hasPhoto: false,
};

/**
 * Build a plausible frontend engineer resume to grade.
 * @param overrides - fields merged over the defaults
 * @returns a Resume
 */
const base = (overrides: Partial<Resume> = {}): Resume => {
  return {
    basics: { name: "Jane Doe", email: "jane.doe@gmail.com", label: "Frontend Engineer" },
    work: [
      {
        name: "Acme",
        position: "Frontend Engineer",
        startDate: "2022-01",
        highlights: ["Built the checkout in React and TypeScript, cutting load time by 40%"],
      },
    ],
    skills: [{ name: "Languages", keywords: ["TypeScript", "React"] }],
    ...overrides,
  };
};

/**
 * List the ids of some findings.
 * @param findings - findings to read
 * @returns the ids
 */
const ids = (findings: { id: string }[]) => findings.map((f) => f.id);

describe("professionalism", () => {
  test("own-domain email beats gmail", () => {
    const own = grade(
      base({ basics: { ...base().basics, email: "jane@jane.dev", url: "https://jane.dev" } }),
      US,
    );
    const gmail = grade(base(), US);
    expect(own.professionalism.score).toBeGreaterThan(gmail.professionalism.score);
    expect(ids(own.professionalism.findings)).toContain("email-matches-site");
  });

  test("joke handle is penalised", () => {
    const r = grade(base({ basics: { ...base().basics, email: "xXsniperXx@gmail.com" } }), US);
    expect(ids(r.professionalism.findings)).toContain("email-handle");
  });

  test("US resume with a photo loses points", () => {
    const r = grade(base(), { ...US, layout: { ...LAYOUT, hasPhoto: true } });
    expect(ids(r.professionalism.findings)).toContain("photo-avoid");
  });
});

describe("larp", () => {
  const many = (n: number) => [
    { name: "All", keywords: Array.from({ length: n }, (_, i) => `Skill${i}`) },
  ];

  test("45 skills scores worse than 12", () => {
    expect(grade(base({ skills: many(45) }), US).larp.score).toBeGreaterThan(
      grade(base({ skills: many(12) }), US).larp.score,
    );
  });

  test("listed but unused skills are named as evidence", () => {
    const r = grade(
      base({
        skills: [{ keywords: ["TypeScript", "React", "Django", "Flask", "Laravel", "Rails"] }],
      }),
      US,
    );
    const f = r.larp.findings.find((x) => x.id === "unused-skills");
    expect(f?.evidence).toContain("Django");
    expect(f?.evidence).not.toContain("React");
  });

  test("title with no backing skills", () => {
    const r = grade(base({ basics: { name: "J", label: "Machine Learning Engineer" } }), US);
    expect(ids(r.larp.findings)).toContain("title-mismatch");
  });

  test("years of a tool older than the tool", () => {
    const r = grade(
      base({ basics: { name: "J", summary: "10 years of experience with Bun and React." } }),
      US,
    );
    expect(ids(r.larp.findings)).toContain("tool-age");
  });
});

describe("hirability and flags", () => {
  test("revenue figure adds a finding", () => {
    const r = grade(
      base({
        work: [
          {
            name: "Studio",
            position: "Founder",
            startDate: "2024-03",
            summary: "Agency with 3 clients and $20,000+ in revenue.",
          },
        ],
      }),
      US,
    );
    expect(ids(r.hirability.findings)).toContain("real-figures");
  });

  test("founder without figures is a flag, not a score change", () => {
    const withFigures = grade(
      base({
        work: [
          {
            name: "Startup",
            position: "Founder",
            startDate: "2024-01",
            summary: "Built a SaaS with $5k MRR.",
          },
        ],
      }),
      US,
    );
    const without = grade(
      base({
        work: [
          { name: "Startup", position: "Founder", startDate: "2024-01", summary: "Built a SaaS." },
        ],
      }),
      US,
    );
    expect(ids(without.flags)).toContain("founder-no-figures");
    expect(ids(withFigures.flags)).not.toContain("founder-no-figures");
    expect(without.flags.every((f) => f.delta === 0)).toBe(true);
  });
});

describe("edge cases", () => {
  test("image-only PDF hits ATS and flags", () => {
    const r = grade({ basics: {} }, { ...US, layout: { ...LAYOUT, imageOnly: true } });
    expect(ids(r.ats!.findings)).toContain("image-only");
    expect(ids(r.flags)).toContain("scanned");
  });

  test("JSON input has no ATS score", () => {
    expect(grade(base(), US).ats).toBeUndefined();
  });

  test("summary counts against a resume but for a CV", () => {
    const r = base({
      basics: {
        name: "J",
        label: "Backend Engineer",
        summary: "Builds payment APIs in Go for 40 merchants at Stripe.",
      },
    });
    const ids = (o: GradeOptions) => grade(r, o).personality.findings.map((f) => f.id);
    expect(ids(US)).toContain("summary-resume");
    expect(ids({ ...US, docType: "cv" })).toContain("summary");
    expect(
      grade(base({ basics: { name: "J" } }), US).personality.findings.map((f) => f.id),
    ).toContain("label-missing");
  });
});

test("personality reaches 100 on a flawless resume and a flawless CV, and its points add up", () => {
  const projects = ["Atlas", "Beacon", "Comet"].map((name) => ({
    name,
    url: `https://example.com/${name}`,
  }));
  const summary =
    "Frontend engineer building React and TypeScript checkouts at Acme, cut load time 40%.";
  for (const [docType, basics] of [
    ["resume", undefined],
    ["cv", { summary }],
  ] as const) {
    const r = base({ projects, ...(basics && { basics: { ...base().basics, ...basics } }) });
    const p = grade(r, { ...US, docType }).personality;
    expect(p.score).toBe(100);
  }
  const weak = grade(
    base({ basics: { name: "Jane Doe", email: "jane.doe@gmail.com" } }),
    US,
  ).personality;
  expect(weak.score).toBeLessThan(60);
});

test("a check that throws is skipped and flagged; the rest of the grade still runs", () => {
  const broken = {
    ...RULES[0],
    meta: { ...RULES[0].meta, score: "professionalism" as const },
    run: () => {
      throw new Error("boom");
    },
  };
  const r = grade(base(), US, [broken, ...RULES.slice(1)]);
  expect(
    r.flags.some(
      (f) =>
        f.id === "check-failed" &&
        typeof f.message === "object" &&
        f.message.key === "rules.check-failed.message",
    ),
  ).toBe(true);
  expect(r.professionalism.score).toBeGreaterThan(0);
});

test("every point a score gains or loses is a listed line, capping included", () => {
  const strong = base({ basics: { ...base().basics, url: "https://jane.dev", summary: "x" } });
  for (const r of [
    grade(base(), { ...US, layout: LAYOUT }),
    grade(strong, { ...US, layout: LAYOUT }),
    grade({ basics: {} }, US),
  ]) {
    for (const key of ["ats", "professionalism", "personality", "hirability", "larp"] as const) {
      const s = r[key];
      if (!s) continue;
      expect(Math.round(s.start! + s.findings.reduce((n, f) => n + f.delta, 0))).toBe(s.score);
    }
  }
});

test("a clean resume earns a professionalism win, so a flawless page can reach 100", () => {
  const r = grade(
    {
      basics: {
        name: "Ada Example",
        email: "ada@ada.dev",
        url: "https://ada.dev",
        phone: "+1 555 010 0199",
        location: { city: "Austin" },
        profiles: [
          { network: "GitHub", url: "https://github.com/ada" },
          { network: "LinkedIn", url: "https://linkedin.com/in/ada" },
        ],
      },
    },
    { region: "us", docType: "resume" },
  );
  expect(ids(r.professionalism.findings)).toContain("clean");
  expect(r.professionalism.score).toBe(100);
  expect(r.professionalism.findings.some((f) => f.id === "capped" && Math.abs(f.delta) < 1)).toBe(
    false,
  );
});

test("a resume in another language skips the English wording checks and says so", () => {
  const es = base({
    basics: { name: "María Ejemplo", label: "Ingeniera de software" },
    work: [
      {
        name: "Acme",
        position: "Ingeniera backend",
        startDate: "2021-03",
        highlights: [
          "Reduje la latencia de la API un 40 % con una caché en Redis para los clientes de la empresa",
          "Diseñé el servicio de pagos con Go y Postgres para la plataforma de la empresa",
          "Lideré la migración de los datos de los clientes a la nueva base de datos en la nube",
          "Escribí las pruebas del sistema de facturación y la documentación de la API para el equipo",
        ],
      },
    ],
  });
  const r = grade(es, US);
  expect(r.language).toBe("es");
  expect(r.flags.some((f) => f.id === "language")).toBe(true);
  const ids = [r.professionalism, r.hirability, r.larp].flatMap((s) => s.findings.map((f) => f.id));
  expect(ids).not.toContain("first-person");
  expect(grade(base(), US).language).toBe("en");
});
