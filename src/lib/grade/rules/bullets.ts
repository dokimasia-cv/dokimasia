/**
 * @file src/lib/grade/rules/bullets.ts
 * @desc Rules for bullet form: gerund openers, bullets per role, trailing periods, filler

 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { monthIndex, wordCount } from "../text";
import { W } from "../weights";
import { capped, finding, rule } from "./types";

const SRC = "Research: Static Text Heuristics";
// -ing words that open a bullet as a noun or a preposition, not as a verb.
const NOT_GERUND = new Set([
  "engineering",
  "marketing",
  "training",
  "teaching",
  "testing",
  "networking",
  "accounting",
  "programming",
  "during",
  "using",
  "according",
  "following",
  "including",
  "ongoing",
  "machine-learning",
  "onboarding",
  "king",
  "string",
  "spring",
  "nothing",
  "everything",
]);
// Words that take up room and say nothing. Kept narrow: "dynamic" and "dedicated" are real technical words.
export const FILLER = [
  "successfully",
  "utilized",
  "utilised",
  "utilizing",
  "utilising",
  "in order to",
  "results-driven",
  "synergy",
  "go-getter",
  "rockstar",
  "ninja",
  "guru",
  "team player",
  "self-starter",
  "proven track record",
  "thought leader",
  "out of the box",
  "best-in-class",
  "cutting-edge",
  "world-class",
  "passionate",
  "hands-on experience",
  "day-to-day",
  "on a daily basis",
];
const FILLER_RE = new RegExp(`\\b(?:${FILLER.join("|")})\\b`, "gi");

/**
 * Find filler phrases in a bullet.
 * @param text - bullet text
 * @returns the distinct filler phrases found, lowercased
 */
export const fillerIn = (text: string): string[] => {
  return [...new Set((text.match(FILLER_RE) ?? []).map((w) => w.toLowerCase()))];
};

/**
 * Tell whether a bullet opens with an -ing word used as a verb. Words like "engineering" and
 * "marketing" are nouns and do not count.
 * @param text - bullet text
 * @returns true when the first word is a gerund
 */
export const isGerundOpener = (text: string): boolean => {
  const first =
    text
      .trim()
      .split(/\s+/)[0]
      ?.toLowerCase()
      .replace(/[^a-z-]/g, "") ?? "";
  return first.length > 5 && first.endsWith("ing") && !NOT_GERUND.has(first);
};

/**
 * Split text into the set of adjacent word pairs.
 * @param text - text to split
 * @returns the lowercase word pairs
 */
const shingles = (text: string): Set<string> => {
  const words = text.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  return new Set(words.slice(1).map((w, i) => `${words[i]} ${w}`));
};

/**
 * Measure how alike two lines are, as Jaccard similarity over word pairs: 1 for identical
 * lines, near 0 for unrelated ones.
 * @param a - first line
 * @param b - second line
 * @returns a value from 0 to 1
 */
export const similarity = (a: string, b: string): number => {
  const [x, y] = [shingles(a), shingles(b)];
  if (!x.size || !y.size) return 0;
  let both = 0;
  for (const s of x) if (y.has(s)) both++;
  return both / (x.size + y.size - both);
};

export const bulletRules = [
  rule(
    {
      id: "gerund-opener",
      score: "hirability",
      title: "Verbs, not -ing forms",
      why: "'Developing features' in a finished role reads as a duty list. The past-tense verb says it got done.",
      source: SRC,
    },
    (c) => {
      const hits = c.highlights.filter((h) => !h.current && isGerundOpener(h.text));
      return hits.length
        ? [
            finding(
              "gerund-opener",
              capped(hits.length, W["gerund-opener"], W["gerund-opener-cap"]),
              "Bullets open with an -ing form in a role that has ended. Use the past-tense verb.",
              hits[0].text,
              { paths: hits.map((h) => h.path) },
            ),
          ]
        : [];
    },
  ),
  rule(
    {
      id: "bullets-per-role",
      score: "hirability",
      title: "Bullets per role",
      why: "Recent roles carry the weight: one bullet undersells them, more than seven buries the best one, and old roles need the fewest.",
      source: "Gergely Orosz, The Tech Resume Inside Out",
    },
    (c) => {
      const work = c.resume.work ?? [];
      const count = (i: number) => (work[i].highlights ?? []).filter((h) => h.trim()).length;
      const label = (i: number) => [work[i].position, work[i].name].filter(Boolean).join(" @ ");
      const out = [];
      // Only when other roles do use bullets, so prose-style resumes are not hit.
      const usesBullets = work.some((_, i) => count(i) >= 2);
      const few = work
        .map((_, i) => i)
        .filter(
          (i) =>
            i < 2 &&
            usesBullets &&
            count(i) <= 1 &&
            wordCount(work[i].summary ?? "") < 15 &&
            !work[i].engagements?.length,
        );
      if (few.length)
        out.push(
          finding(
            "bullets-few",
            W["bullets-few"],
            "A recent role has one bullet or none. Two to five is the usual range.",
            few.map(label).join("; "),
            { paths: few.map((i) => `work[${i}]`) },
          ),
        );
      const many = work.map((_, i) => i).filter((i) => count(i) > 7);
      if (many.length)
        out.push(
          finding(
            "bullets-many",
            capped(many.length, W["bullets-many"], W["bullets-many-cap"]),
            "More than seven bullets in one role. Keep the strongest five.",
            many.map((i) => `${label(i)}: ${count(i)}`).join("; "),
            { paths: many.map((i) => `work[${i}]`) },
          ),
        );
      const old = work
        .map((_, i) => i)
        .filter((i) => {
          const end = monthIndex(work[i].endDate, true);
          return (
            i > 0 &&
            !many.includes(i) &&
            end !== undefined &&
            c.month - end >= 120 &&
            count(i) > 3 &&
            count(i) >= count(0)
          );
        });
      if (old.length)
        out.push(
          finding(
            "bullets-old",
            W["bullets-old"],
            "A role that ended 10+ years ago has as many bullets as the latest one. Cut it to two or three.",
            old.map(label).join("; "),
            { paths: old.map((i) => `work[${i}]`) },
          ),
        );
      return out;
    },
  ),
  rule(
    {
      id: "trailing-period",
      score: "professionalism",
      title: "Bullet punctuation",
      why: "Some bullets ending in a period and others not is the most visible consistency slip on a page.",
      source: SRC,
    },
    (c) => {
      const ends = c.points.filter((p) => /[.!?]$/.test(p.text.trim()));
      const open = c.points.filter((p) => !/[.!?]$/.test(p.text.trim()));
      const minority = ends.length <= open.length ? ends : open;
      if (c.points.length < 4 || minority.length < 2 || minority.length / c.points.length < 0.1)
        return [];
      return [
        finding(
          "trailing-period",
          W["trailing-period"],
          "Some bullets end with a period and some do not. Pick one.",
          `${ends.length} with, ${open.length} without`,
          { paths: minority.map((p) => p.path), fix: "bullet-periods" },
        ),
      ];
    },
  ),
  rule(
    {
      id: "filler",
      score: "personality",
      title: "No filler words",
      why: "'Successfully', 'utilized' and 'in order to' add length and no information. Cutting them makes room for the result.",
      source: SRC,
    },
    (c) => {
      const hits = c.points.filter((p) => fillerIn(p.text).length);
      const words = [...new Set(hits.flatMap((p) => fillerIn(p.text)))];
      return hits.length
        ? [
            finding(
              "filler",
              capped(hits.length, W.filler, W["filler-cap"]),
              "Filler words in bullets. Cut them.",
              words.join(", "),
              { paths: hits.map((p) => p.path) },
            ),
          ]
        : [];
    },
  ),
  rule(
    {
      id: "duplicate-bullet",
      score: "professionalism",
      title: "No repeated bullets",
      why: "The same bullet under two roles reads as copy-paste and wastes a line.",
      source: SRC,
    },
    (c) => {
      const ps = c.points.filter((p) => wordCount(p.text) >= 5);
      const pairs: [(typeof ps)[number], (typeof ps)[number]][] = [];
      for (let i = 0; i < ps.length; i++)
        for (let j = i + 1; j < ps.length; j++)
          if (similarity(ps[i].text, ps[j].text) >= 0.6) pairs.push([ps[i], ps[j]]);
      return pairs.length
        ? [
            finding(
              "duplicate-bullet",
              capped(pairs.length, W["duplicate-bullet"], W["duplicate-bullet-cap"]),
              "Two bullets say nearly the same thing.",
              pairs[0][1].text,
              { paths: [...new Set(pairs.flatMap(([a, b]) => [a.path, b.path]))] },
            ),
          ]
        : [];
    },
  ),
];
