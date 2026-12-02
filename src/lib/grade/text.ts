import type { Resume, Work } from "../resume/types";

export const BUZZWORDS = [
  "passionate", "results-driven", "results driven", "dynamic", "synergy", "go-getter", "rockstar", "ninja",
  "guru", "detail-oriented", "hard-working", "hardworking", "team player", "self-starter", "motivated",
  "innovative", "dedicated", "enthusiastic", "proven track record", "thought leader", "visionary",
  "out of the box", "fast-paced", "highly skilled", "seasoned", "wizard", "leverage", "best-in-class",
];

export const ACTION_VERBS = new Set(
  ("built shipped led designed engineered launched created developed implemented architected migrated " +
    "reduced cut increased grew improved automated scaled founded delivered owned wrote rewrote optimized " +
    "deployed integrated managed mentored drove established extended set refactored maintained ran " +
    "contributed co-designed co-founded prototyped published hired trained negotiated secured raised sold " +
    "analyzed researched replaced introduced organized coordinated produced redesigned streamlined")
    .split(" "),
);

export const VAGUE = [
  "significantly", "greatly", "various", "numerous", "many", "helped with", "responsible for",
  "worked on", "involved in", "assisted with", "duties included", "etc",
];

export const QUANTIFIED = /\d+(?:[.,]\d+)?\s?(?:%|x\b|k\b|m\b|ms\b|\+)|\$\s?\d|\b\d{2,}\b/i;
export const MONEY = /\$\s?\d[\d,.]*\s?[kKmMbB]?\+?|\d[\d,.]*\s?(?:k|m)?\s?(?:usd|eur|gbp)\b/i;
export const SCALE = /\b\d[\d,.]*\s?[kKmM]?\+?\s+(?:users|clients|customers|downloads|players|members|subscribers|installs|tenants|vendors|students|businesses|stores|sites)\b|\b(?:thousands|millions|hundreds) of (?:\w+ )?(?:users|clients|customers|players|members)\b/i;

// Roles plus any client engagements nested under them.
export function allWork(resume: Resume): Work[] {
  return (resume.work ?? []).flatMap((w) => [w, ...(w.engagements ?? [])]);
}

// Every sentence the person wrote outside the skills section.
// With titles off, job titles are left out so a title cannot back up itself.
export function corpus(resume: Resume, titles = true): string {
  const parts: (string | undefined)[] = [titles ? resume.basics.label : undefined, resume.basics.summary];
  for (const w of allWork(resume)) parts.push(titles ? w.position : undefined, w.name, w.summary, ...(w.highlights ?? []));
  for (const p of resume.projects ?? []) parts.push(p.name, p.description, ...(p.keywords ?? []), ...(p.highlights ?? []));
  for (const a of resume.awards ?? []) parts.push(a.title, a.summary);
  for (const c of resume.certificates ?? []) parts.push(c.name);
  return parts.filter(Boolean).join("\n");
}

export function bullets(resume: Resume): string[] {
  return [
    ...allWork(resume).flatMap((w) => [w.summary, ...(w.highlights ?? [])]),
    ...(resume.projects ?? []).flatMap((p) => [p.description, ...(p.highlights ?? [])]),
  ].filter((s): s is string => !!s);
}

export function skillTerms(resume: Resume): string[] {
  return (resume.skills ?? []).flatMap((s) => (s.keywords?.length ? s.keywords : s.name ? [s.name] : []));
}

export function countMatches(text: string, words: string[]): string[] {
  const lower = text.toLowerCase();
  return words.filter((w) => new RegExp(`\\b${w.replace(/[-+]/g, "\\$&")}\\b`).test(lower));
}
