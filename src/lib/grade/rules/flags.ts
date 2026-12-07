/**
 * @file src/lib/grade/rules/flags.ts
 * @desc Zero-point flags that raise a question without changing a score: founder figures, gaps,

 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { msg } from "@/i18n/msg";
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
    },
    (c) =>
      (c.resume.work ?? []).flatMap((w) => {
        const role = `${w.position ?? ""} ${w.name ?? ""}`;
        const text = [w.summary, ...(w.highlights ?? [])].join(" ");
        return FOUNDER.test(role) &&
          !MONEY.test(text) &&
          !SCALE.test(text) &&
          !/\d+\+?\s+clients/i.test(text)
          ? [finding("founder-no-figures", 0, msg("rules.founder-no-figures.message"), role.trim())]
          : [];
      }),
  ),
  rule(
    {
      id: "gap",
      score: "flag",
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
            finding(
              "gap",
              0,
              msg("rules.gap.message", { months: s.start - reach, label: s.label ?? "" }),
              undefined,
              {
                paths: [s.path],
              },
            ),
          );
        reach = Math.max(reach, s.end);
      }
      return out;
    },
  ),
  rule({ id: "scanned", score: "flag" }, (c) =>
    c.layout?.imageOnly ? [finding("scanned", 0, msg("rules.scanned.message"))] : [],
  ),
  rule(
    {
      id: "personal-data-flag",
      score: "flag",
    },
    (c) => {
      const m = JSON.stringify(c.resume).match(SENSITIVE);
      return m ? [finding("personal-data", 0, msg("rules.personal-data.message"), m[0])] : [];
    },
  ),
  rule({ id: "photo-neutral", score: "flag" }, (c) =>
    c.region.photo[c.opts.docType] === "neutral" && c.layout?.hasPhoto
      ? [
          finding(
            "photo",
            0,
            msg("rules.photo.message", { label: msg(`common.regions.${c.regionId}`) }),
          ),
        ]
      : [],
  ),
  rule(
    {
      id: "ai-tell",
      score: "flag",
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
        ? [finding("ai-tell", 0, msg("rules.ai-tell.message"), tells.join(", "))]
        : [];
    },
  ),
  rule(
    {
      id: "hidden-text-flag",
      score: "flag",
    },
    (c) =>
      (c.layout?.tinyText ?? 0) >= 3
        ? [finding("hidden-text", 0, msg("rules.hidden-text.message"))]
        : [],
  ),
];
