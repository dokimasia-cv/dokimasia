/**
 * @file src/lib/grade/rules/flags.ts
 * @desc Zero-point flags that raise a question without changing a score: founder figures, gaps,

 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { MONEY, monthIndex, SCALE } from "../text";
import { finding, rule } from "./types";

const FOUNDER = /\b(?:founder|co-founder|ceo|cto|owner|self-employed|freelance)\b/i;
const SENSITIVE = /\b(?:date of birth|dob|marital status|nationality|religion)\b/i;
const AI_TELLS = [
  "spearheaded",
  "leveraged",
  "leveraging",
  "delve",
  "seamless",
  "seamlessly",
  "robust",
  "pivotal",
  "showcasing",
  "intricate",
  "realm",
  "tapestry",
  "meticulous",
  "fostered",
  "orchestrated",
  "synergy",
];

/**
 * Compute the population variance of a list of numbers.
 * @param ns - numbers, non-empty
 * @returns the mean squared distance from the mean
 */
const variance = (ns: number[]): number => {
  const mean = ns.reduce((a, b) => a + b, 0) / ns.length;
  return ns.reduce((a, b) => a + (b - mean) ** 2, 0) / ns.length;
};

export const flagRules = [
  rule(
    {
      id: "founder-no-figures",
      score: "flag",
      title: "Founder figures",
      why: "Recruiters will ask about revenue, users or clients.",
    },
    (c) =>
      (c.resume.work ?? []).flatMap((w) => {
        const role = `${w.position ?? ""} ${w.name ?? ""}`;
        const text = [w.summary, ...(w.highlights ?? [])].join(" ");
        return FOUNDER.test(role) &&
          !MONEY.test(text) &&
          !SCALE.test(text) &&
          !/\d+\+?\s+clients/i.test(text)
          ? [
              finding(
                "founder-no-figures",
                0,
                "Founder/owner role with no revenue, users or client count. Recruiters will ask.",
                role.trim(),
              ),
            ]
          : [];
      }),
  ),
  rule(
    {
      id: "gap",
      score: "flag",
      title: "Employment gaps",
      why: "Gaps over 6 months get asked about; have the answer ready. Time in education counts as explained.",
    },
    (c) => {
      if (c.stage === "student") return [];
      const span = (
        path: string,
        label: string | undefined,
        start?: string,
        end?: string,
        work = true,
      ) => ({
        path,
        label,
        work,
        start: monthIndex(start),
        end: end ? (monthIndex(end, true) ?? Infinity) : Infinity,
      });
      const spans = [
        ...(c.resume.work ?? []).map((w, i) =>
          span(`work[${i}]`, w.name ?? w.position, w.startDate, w.endDate),
        ),
        // A degree with only an end date still covers the years before it.
        ...(c.resume.education ?? []).map((e, i) =>
          span(
            `education[${i}]`,
            e.institution,
            e.startDate ?? e.endDate,
            e.endDate ?? e.startDate,
            false,
          ),
        ),
      ]
        .filter((s): s is typeof s & { start: number } => s.start !== undefined)
        .sort((a, b) => a.start - b.start);
      const out = [];
      let reach = -Infinity;
      for (const s of spans) {
        if (s.work && reach !== -Infinity && s.start - reach > 6)
          out.push(
            finding("gap", 0, `Gap of ${s.start - reach} months before ${s.label}.`, undefined, {
              paths: [s.path],
            }),
          );
        reach = Math.max(reach, s.end);
      }
      return out;
    },
  ),
  rule(
    { id: "scanned", score: "flag", title: "Scanned PDF", why: "Nothing could be read." },
    (c) =>
      c.layout?.imageOnly
        ? [finding("scanned", 0, "Looks scanned or image-only. Nothing could be read.")]
        : [],
  ),
  rule(
    {
      id: "personal-data-flag",
      score: "flag",
      title: "Personal data",
      why: "Shown everywhere so you can decide per application.",
    },
    (c) => {
      const m = JSON.stringify(c.resume).match(SENSITIVE);
      return m
        ? [
            finding(
              "personal-data",
              0,
              "Contains personal data (birth date, marital status or nationality).",
              m[0],
            ),
          ]
        : [];
    },
  ),
  rule(
    { id: "photo-neutral", score: "flag", title: "Photo", why: "Photo norms vary in this region." },
    (c) =>
      c.region.photo[c.opts.docType] === "neutral" && c.layout?.hasPhoto
        ? [finding("photo", 0, `Photo included. Norms vary in ${c.region.label}.`)]
        : [],
  ),
  rule(
    {
      id: "ai-tell",
      score: "flag",
      title: "Overused phrasing",
      why: "Several stock phrases plus uniform bullets read as template text. Never scored: false positives are common.",
      source: "Research: Static Text Heuristics",
    },
    (c) => {
      const lower = c.corpus.toLowerCase();
      const tells = AI_TELLS.filter((w) => new RegExp(`\\b${w}\\b`).test(lower));
      if (tells.length < 3) return [];
      const lengths = c.highlights.map((h) => h.text.split(/\s+/).length);
      const uniform = lengths.length >= 5 && Math.sqrt(variance(lengths)) < 3;
      const dashes = c.bullets.filter((b) => b.includes("—")).length >= 3;
      return uniform || dashes
        ? [
            finding(
              "ai-tell",
              0,
              "Stock phrasing and very even bullets. Rewrite a few in your own words.",
              tells.join(", "),
            ),
          ]
        : [];
    },
  ),
  rule(
    {
      id: "hidden-text-flag",
      score: "flag",
      title: "Hidden text",
      why: "Integrity: hidden keywords are spotted and held against you.",
    },
    (c) =>
      (c.layout?.tinyText ?? 0) >= 3
        ? [finding("hidden-text", 0, "Possible hidden text (tiny or off-page).")]
        : [],
  ),
];
