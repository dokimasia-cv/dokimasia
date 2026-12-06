import type { Resume, Work } from "../resume/types";

export const BUZZWORDS = [
  "passionate",
  "results-driven",
  "results driven",
  "dynamic",
  "synergy",
  "go-getter",
  "rockstar",
  "ninja",
  "guru",
  "detail-oriented",
  "hard-working",
  "hardworking",
  "team player",
  "self-starter",
  "motivated",
  "innovative",
  "dedicated",
  "enthusiastic",
  "proven track record",
  "thought leader",
  "visionary",
  "out of the box",
  "fast-paced",
  "highly skilled",
  "seasoned",
  "wizard",
  "leverage",
  "best-in-class",
];

export const ACTION_VERBS = new Set(
  (
    "built shipped led designed engineered launched created developed implemented architected migrated " +
    "reduced cut increased grew improved automated scaled founded delivered owned wrote rewrote optimized " +
    "deployed integrated managed mentored drove established extended set refactored maintained ran " +
    "contributed co-designed co-founded prototyped published hired trained negotiated secured raised sold " +
    "analyzed researched replaced introduced organized coordinated produced redesigned streamlined"
  ).split(" "),
);

export const VAGUE = [
  "significantly",
  "greatly",
  "various",
  "numerous",
  "many",
  "helped with",
  "responsible for",
  "worked on",
  "involved in",
  "assisted with",
  "duties included",
  "etc",
];

export const QUANTIFIED = /\d+(?:[.,]\d+)?\s?(?:%|x\b|k\b|m\b|ms\b|\+)|\$\s?\d|\b\d{2,}\b/i;
export const METHOD =
  /\b(?:by|using|via|through|with|built|building|rewriting|migrating|introducing|automating)\b/i;
export const MONEY = /\$\s?\d[\d,.]*\s?[kKmMbB]?\+?|\d[\d,.]*\s?(?:k|m)?\s?(?:usd|eur|gbp)\b/i;
export const SCALE =
  /\b\d[\d,.]*\s?[kKmM]?\+?\s+(?:users|clients|customers|downloads|players|members|subscribers|installs|tenants|vendors|students|businesses|stores|sites)\b|\b(?:thousands|millions|hundreds) of (?:\w+ )?(?:users|clients|customers|players|members)\b/i;

// Roles plus any client engagements nested under them.
export const allWork = (resume: Resume): Work[] => {
  return (resume.work ?? []).flatMap((w) => [w, ...(w.engagements ?? [])]);
};

// Every sentence the person wrote outside the skills section.
// With titles off, job titles are left out so a title cannot back up itself.
export const corpus = (resume: Resume, titles = true): string => {
  const parts: (string | undefined)[] = [
    titles ? resume.basics.label : undefined,
    resume.basics.summary,
  ];
  for (const w of allWork(resume))
    parts.push(titles ? w.position : undefined, w.name, w.summary, ...(w.highlights ?? []));
  for (const p of resume.projects ?? [])
    parts.push(p.name, p.description, ...(p.keywords ?? []), ...(p.highlights ?? []));
  for (const v of resume.volunteer ?? [])
    parts.push(titles ? v.position : undefined, v.organization, v.summary, ...(v.highlights ?? []));
  for (const a of resume.awards ?? []) parts.push(a.title, a.summary);
  for (const c of resume.certificates ?? []) parts.push(c.name);
  for (const p of resume.publications ?? []) parts.push(p.name, p.summary);
  return parts.filter(Boolean).join("\n");
};

/** A sentence with its place in the resume. `bullet` is false for summaries and descriptions. */
export type Located = {
  text: string;
  path: string;
  entry: string;
  current: boolean;
  bullet: boolean;
  kind: "work" | "project" | "volunteer";
};

// Every summary, description and bullet under work, projects and volunteering, in reading order.
export const located = (resume: Resume): Located[] => {
  const out: Located[] = [];
  const add = (
    kind: Located["kind"],
    entry: string,
    current: boolean,
    lead: [string, string | undefined],
    highlights?: string[],
  ) => {
    if (lead[1])
      out.push({ text: lead[1], path: `${entry}.${lead[0]}`, entry, current, bullet: false, kind });
    highlights?.forEach((text, j) => {
      if (text)
        out.push({ text, path: `${entry}.highlights[${j}]`, entry, current, bullet: true, kind });
    });
  };
  (resume.work ?? []).forEach((w, i) => {
    add("work", `work[${i}]`, !w.endDate, ["summary", w.summary], w.highlights);
    (w.engagements ?? []).forEach((e, k) => {
      add("work", `work[${i}].engagements[${k}]`, !e.endDate, ["summary", e.summary], e.highlights);
    });
  });
  (resume.projects ?? []).forEach((p, i) => {
    add("project", `projects[${i}]`, !p.endDate, ["description", p.description], p.highlights);
  });
  (resume.volunteer ?? []).forEach((v, i) => {
    add("volunteer", `volunteer[${i}]`, !v.endDate, ["summary", v.summary], v.highlights);
  });
  return out;
};

export const bullets = (resume: Resume): string[] => {
  return located(resume).map((l) => l.text);
};

// Month count since year 0. A bare year reads as January, or December when it ends a range.
export const monthIndex = (iso?: string, end = false): number | undefined => {
  const m = iso?.match(/^(\d{4})(?:-(\d{2}))?/);
  if (!m) return undefined;
  return Number(m[1]) * 12 + (m[2] ? Number(m[2]) - 1 : end ? 11 : 0);
};

export const WEAK_OPENER =
  /^(?:responsible for|helped|help|worked on|assisted|involved in|tasked with|participated in|duties included|in charge of)\b/i;
export const FIRST_PERSON = /\b(?:I|me|my|myself)\b/g;
export const PASSIVE = /\b(?:is|are|was|were|be|been|being)\s+(?:\w+ly\s+)?(\w+(?:ed|en))\b/i;
// Participles that read as adjectives after "is/was".
export const ADJECTIVE_PARTICIPLES = new Set([
  "interested",
  "experienced",
  "skilled",
  "based",
  "focused",
  "involved",
  "used",
  "excited",
  "dedicated",
  "motivated",
  "open",
  "often",
  "given",
  "even",
  "seen",
]);

export const isPassive = (text: string): boolean => {
  const m = text.match(PASSIVE);
  return !!m && !ADJECTIVE_PARTICIPLES.has(m[1].toLowerCase());
};

export const wordCount = (text: string): number => {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
};

// First word of a bullet, lowercased, letters only.
export const leadVerb = (text: string): string => {
  return (text.trim().split(/\s+/)[0] ?? "").toLowerCase().replace(/[^a-z-]/g, "");
};

export const skillTerms = (resume: Resume): string[] => {
  return (resume.skills ?? []).flatMap((s) =>
    s.keywords?.length ? s.keywords : s.name ? [s.name] : [],
  );
};

export const countMatches = (text: string, words: string[]): string[] => {
  const lower = text.toLowerCase();
  return words.filter((w) =>
    new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\-]/g, "\\$&")}\\b`).test(lower),
  );
};

// Characters that look fine on screen and break copy-paste, search or a parser.
export const ODD_CHARS: [string, RegExp][] = [
  ["zero-width character", /[\u200B-\u200D\u2060\uFEFF\u00AD]/g],
  ["ligature", /[\uFB00-\uFB06]/g],
  ["icon-font glyph", /[\uE000-\uF8FF]/g],
  ["unreadable character", /\uFFFD/g],
];
