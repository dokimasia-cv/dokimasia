/**
 * @file src/lib/grade/rules/larp.ts
 * @desc Rules that look for inflated claims: skill counts, expert-everything lists, unused

 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { msg } from "@/i18n/msg";
import { findSkill, mentions, SKILLS, TOOLING_DOMAINS, UNIVERSAL_DOMAINS } from "../skills";
import { MONEY, SCALE } from "../text";
import { W } from "../weights";
import { capped, finding, rule } from "./types";

const TITLE_DOMAINS: [RegExp, string[]][] = [
  [/\b(?:ml|machine learning|ai engineer|data scientist|deep learning)\b/i, ["ml"]],
  [/\bdata engineer/i, ["data"]],
  [/\bfront[- ]?end\b/i, ["frontend"]],
  [/\bback[- ]?end\b/i, ["backend", "data"]],
  [/\b(?:devops|sre|site reliability|platform engineer|cloud engineer)\b/i, ["devops", "cloud"]],
  [/\b(?:mobile|ios|android)\b/i, ["mobile"]],
  [/\b(?:security|pentest|penetration|cybersecurity)\b/i, ["security"]],
  [/\bgame (?:dev|developer|programmer)/i, ["game"]],
  [/\b(?:full[- ]?stack)\b/i, ["frontend", "backend"]],
];
const YEARS_WITH =
  /(\d{1,2})\+?\s*years?(?:\s+of)?(?:\s+experience)?\s+(?:with|in|using)\s+([A-Za-z][\w.+#-]*(?:\s[A-Z][\w.+#-]*)?)/g;
const PERCENT = /\b\d+(?:\.\d+)?\s?%/;
// A percentage that is a level or a rank, not a change ("94% satisfaction score", "99.9% uptime",
// "top 5%"), needs
// no baseline.
const LEVEL =
  /\btop \d+(?:\.\d+)?\s?%|\d\s?%\s+(?:\w+\s+){0,2}(?:score|rate|ratings?|satisfaction|accuracy|uptime|availability|retention|completion|attendance|occupancy|compliance|on-time|pass rate|coverage)\b/i;
const BASELINE =
  /\bfrom\b.*\bto\b|\b(?:in|within|over)\s+\d+\s+(?:days?|weeks?|months?|years?)|\bper (?:day|week|month|year)\b|\bvs\.?\b|\bcompared\b/i;
const SENIOR = /\b(?:senior|sr\.?|lead|principal|staff|head of|director)\b/i;
const SCOPE =
  /\b(?:team of \d+|\d+\s+(?:engineers|people|reports|developers)|led|owned|managed|mentored|hired|architected)\b/i;
const FOUNDER = /\b(?:founder|co-founder|ceo|owner|self-employed|freelance)\b/i;
const DOMAIN = /\b[a-z0-9-]+\.(?:com|io|dev|co|ai|app|sh|net|org|moe|lt|nl|de|uk|gg|xyz|to)\b/i;

const CUT =
  /\b(?:reduc|decreas|cut|lower|sav|shrank|shrunk|trimm|dropp)\w*\b[^.;]*?\bby\s+(?:over\s+|more than\s+|~)?(\d[\d,]*(?:\.\d+)?)\s?%/i;
/**
 * Parse a number written with thousands separators.
 * @param s - text such as "1,200"
 * @returns the numeric value
 */
const num = (s: string) => Number(s.replace(/,/g, ""));

/**
 * Find a figure that cannot be true or that no reader will believe: a cut of more than 100%, a
 * 1000%+ gain or a 100x+ multiple.
 * @param text - bullet text
 * @returns the offending text, or undefined when nothing looks implausible
 */
export const implausible = (text: string): string | undefined => {
  const cut = text.match(CUT);
  if (cut && num(cut[1]) > 100) return cut[0];
  const pct = [...text.matchAll(/(\d[\d,]*(?:\.\d+)?)\s?%/g)].find((m) => num(m[1]) >= 1000);
  if (pct) return pct[0];
  return [...text.matchAll(/\b(\d[\d,]*)\s?x\b/gi)].find((m) => num(m[1]) >= 100)?.[0];
};

export const larpRules = [
  rule(
    {
      id: "skill-count",
      score: "larp",
    },
    (c) => {
      const n = c.skills.terms.length;
      if (n <= 25) return [];
      const over = n - 25 + Math.max(0, n - 40);
      return [
        finding(
          "skill-count",
          Math.min(over * W["skill-count"], W["skill-count-cap"]),
          msg("rules.skill-count.message", { n }),
        ),
      ];
    },
  ),
  rule(
    {
      id: "expert-everything",
      score: "larp",
    },
    (c) => {
      const experts = (c.resume.skills ?? []).filter((s) =>
        /expert|master|advanced|5\/5|10\/10/i.test(s.level ?? ""),
      );
      return experts.length >= 5
        ? [
            finding(
              "expert-everything",
              W["expert-everything"],
              msg("rules.expert-everything.message", { n: experts.length }),
              experts.map((s) => s.name).join(", "),
            ),
          ]
        : [];
    },
  ),
  rule(
    {
      id: "unused-skills",
      score: "larp",
    },
    (c) => {
      // Only dictionary skills: their aliases make a fair match. A free-text skill like "Patient
      // assessment" or "GAAP" is rarely repeated word for word in a bullet, so it proves nothing.
      const described = c.skills.hard.filter((h) => {
        const def = findSkill(h);
        return def && !TOOLING_DOMAINS.has(def.domain);
      });
      if (described.length < 5) return [];
      const unused = described.filter((h) => !mentions(c.corpus, h));
      if (unused.length / described.length <= 0.3) return [];
      return [
        finding(
          "unused-skills",
          Math.min(unused.length * W["unused-skill"], W["unused-skill-cap"]),
          msg("rules.unused-skills.message", { n: unused.length }),
          unused.join(", "),
        ),
      ];
    },
  ),
  rule(
    {
      id: "title-mismatch",
      score: "larp",
    },
    (c) => {
      const title = [c.resume.basics.label, c.resume.work?.[0]?.position].filter(Boolean).join(" ");
      const backed = SKILLS.filter((s) => s.kind === "hard" && mentions(c.body, s.name));
      const domains = new Set(
        [...c.skills.hard.map((h) => findSkill(h)?.domain), ...backed.map((s) => s.domain)].filter(
          Boolean,
        ),
      );
      for (const [re, need] of TITLE_DOMAINS) {
        if (re.test(title) && !need.some((d) => domains.has(d))) {
          const examples = SKILLS.filter((s) => need.includes(s.domain))
            .slice(0, 3)
            .map((s) => s.name);
          return [
            finding(
              "title-mismatch",
              W["title-mismatch"],
              msg("rules.title-mismatch.message", {
                claim: title.match(re)?.[0] ?? "",
                examples: examples.join(", "),
              }),
              title,
            ),
          ];
        }
      }
      return [];
    },
  ),
  rule(
    {
      id: "tool-age",
      score: "larp",
    },
    (c) =>
      [...c.corpus.matchAll(YEARS_WITH)].flatMap((m) => {
        const def = findSkill(m[2]);
        return def?.since && Number(m[1]) > c.now - def.since
          ? [
              finding(
                "tool-age",
                W["tool-age"],
                msg("rules.tool-age.message", { years: m[1], name: def.name, since: def.since }),
                m[0],
              ),
            ]
          : [];
      }),
  ),
  rule(
    {
      id: "vague",
      score: "larp",
    },
    (c) => {
      const hits = c.lines
        .map((l) => ({ l, words: c.words.vague(l.text) }))
        .filter((h) => h.words.length);
      const vague = hits.flatMap((h) => h.words);
      return vague.length
        ? [
            finding(
              "vague",
              Math.min(vague.length * W.vague, W["vague-cap"]),
              msg("rules.vague.message"),
              [...new Set(vague)].join(", "),
              { paths: hits.map((h) => h.l.path) },
            ),
          ]
        : [];
    },
  ),
  rule(
    {
      id: "no-baseline",
      score: "larp",
    },
    (c) => {
      // Impossible figures are scored by their own rule, not twice.
      const bare = c.lines.filter(
        (l) =>
          PERCENT.test(l.text) &&
          !BASELINE.test(l.text) &&
          !LEVEL.test(l.text) &&
          !SCALE.test(l.text) &&
          !implausible(l.text),
      );
      return bare.length
        ? [
            finding(
              "no-baseline",
              capped(bare.length, W["no-baseline"], W["no-baseline-cap"]),
              msg("rules.no-baseline.message"),
              bare[0].text,
              { paths: bare.map((l) => l.path) },
            ),
          ]
        : [];
    },
  ),
  rule(
    {
      id: "soft-heavy",
      score: "larp",
    },
    (c) =>
      c.skills.soft.length >= 5 && c.skills.soft.length > c.skills.hard.length
        ? [finding("soft-heavy", W["soft-heavy"], msg("rules.soft-heavy.message"))]
        : [],
  ),
  rule(
    {
      id: "scattered",
      score: "larp",
    },
    (c) => {
      const listed = new Set(
        c.skills.hard
          .map((h) => findSkill(h)?.domain)
          .filter((d): d is string => !!d && !UNIVERSAL_DOMAINS.has(d)),
      );
      return listed.size >= 5
        ? [
            finding(
              "scattered",
              W.scattered,
              msg("rules.scattered.message", { size: listed.size }),
              [...listed].join(", "),
            ),
          ]
        : [];
    },
  ),
  rule(
    {
      id: "title-scope",
      score: "larp",
    },
    (c) => {
      const hits = (c.resume.work ?? []).filter((w) => {
        if (!SENIOR.test(w.position ?? "") || FOUNDER.test(w.position ?? "")) return false;
        const start = Number(w.startDate?.slice(0, 4));
        const end = w.endDate ? Number(w.endDate.slice(0, 4)) : c.now;
        const text = [w.summary, ...(w.highlights ?? [])].join(" ");
        return start && end - start < 2 && !SCOPE.test(text);
      });
      return hits.length
        ? [
            finding(
              "title-scope",
              W["title-scope"],
              msg("rules.title-scope.message"),
              hits.map((w) => `${w.position} @ ${w.name}`).join(", "),
            ),
          ]
        : [];
    },
  ),
  rule(
    {
      id: "founder-entity",
      score: "larp",
    },
    (c) => {
      const vague = (c.resume.work ?? []).filter((w) => {
        if (!FOUNDER.test(`${w.position ?? ""} ${w.name ?? ""}`)) return false;
        const text = [w.name, w.url, w.summary, ...(w.highlights ?? [])].join(" ");
        const hasName = !!w.name && !/self[- ]employed|freelance|independent|stealth/i.test(w.name);
        const hasProof = !!w.url || DOMAIN.test(text) || MONEY.test(text) || SCALE.test(text);
        return !(hasName && hasProof);
      });
      return vague.length
        ? [
            finding(
              "founder-entity",
              W["founder-entity"],
              msg("rules.founder-entity.message"),
              vague.map((w) => w.position ?? w.name).join(", "),
            ),
          ]
        : [];
    },
  ),
  rule(
    {
      id: "implausible-metric",
      score: "larp",
    },
    (c) => {
      const hits = c.lines.map((l) => ({ l, m: implausible(l.text) })).filter((h) => h.m);
      return hits.length
        ? [
            finding(
              "implausible-metric",
              capped(hits.length, W["implausible-metric"], W["implausible-metric-cap"]),
              msg("rules.implausible-metric.message"),
              hits[0].l.text,
              { paths: hits.map((h) => h.l.path) },
            ),
          ]
        : [];
    },
  ),
  rule(
    {
      id: "metric-reused",
      score: "larp",
    },
    (c) => {
      const seen = new Map<string, string[]>();
      for (const l of c.lines)
        for (const m of new Set(
          (l.text.match(/\b\d+(?:\.\d+)?\s?%/g) ?? []).map((x) => x.replace(/\s/g, "")),
        ))
          seen.set(m, [...(seen.get(m) ?? []), l.path]);
      const reused = [...seen.entries()].filter(([m, paths]) => paths.length >= 3 && m !== "100%");
      return reused.length
        ? [
            finding(
              "metric-reused",
              capped(reused.length, W["metric-reused"], W["metric-reused-cap"]),
              msg("rules.metric-reused.message"),
              reused.map(([m, paths]) => `${m} in ${paths.length} bullets`).join(", "),
              { paths: reused.flatMap(([, paths]) => paths) },
            ),
          ]
        : [];
    },
  ),
];
