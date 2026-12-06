/**
 * @file src/lib/grade/path.ts
 * @desc Works out what stands between each score and its best, from the lost points in the

 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { DocType } from "../resume/types";
import type { Finding, GradeResult, ScoreKey } from "./types";
import { BASE } from "./types";
import { W } from "./weights";

// What stands between each score and its best: the lines that cost points, and the
// wins not yet earned in full. Read off the findings, so it always agrees with them.

export type Step = {
  /** Points the score would gain, already scaled like the findings. */
  gain: number;
  text: string;
  evidence?: string;
  /** A finding to fix or jump from, when the step is a lost point. */
  finding?: Finding;
};

export type Path = { key: ScoreKey; score: number; target: number; steps: Step[] };

type Win = { id: string; max: number; how: string };

/**
 * List the unscaled best value of every win a score can earn and how to earn it.
 * @param key - which score
 * @param r - grade result
 * @param docType - resume or cv
 * @returns the wins, empty for scores that have none
 */
const wins = (key: ScoreKey, r: GradeResult, docType: DocType): Win[] => {
  if (key === "professionalism")
    return [
      {
        id: "email-own-domain",
        max: W["email-own-domain"],
        how: "Use an email on a domain you own.",
      },
      {
        id: "email-matches-site",
        max: W["email-matches-site"],
        how: "Use an email on the same domain as your website.",
      },
      { id: "location", max: W.location, how: "Add a city, or a city and country." },
      { id: "website", max: W.website, how: "Add a personal website." },
      {
        id: "profiles",
        max: 2 * W.profile,
        how: "Link two profiles, such as GitHub and LinkedIn.",
      },
    ];
  if (key === "personality") {
    const summary = docType === "cv" || r.stage === "changer";
    return [
      { id: "label", max: W.label, how: "Add a headline under your name that says what you do." },
      { id: "projects", max: 3 * W.project, how: "Name three projects." },
      { id: "links", max: W.links, how: "Give a project or role a link people can click." },
      ...(summary
        ? [
            { id: "summary", max: W.summary, how: "Add a short summary." },
            {
              id: "summary-concrete",
              max: W["summary-concrete"],
              how: "Put three specifics in the summary: names, numbers or tools.",
            },
          ]
        : []),
    ];
  }
  if (key === "hirability")
    return [
      {
        id: "xyz",
        max: W["quantified-cap"],
        how: `Give bullets a number and how you got it: each is worth ${W.xyz}, a number alone ${W["metric-only"]}.`,
      },
      {
        id: "real-figures",
        max: W["real-figures-cap"] * (r.early ? W["early-multiplier"] : 1),
        how: "Name real revenue, users or clients, a different figure in each bullet.",
      },
      {
        id: "action-verbs",
        max: W["action-verbs"],
        how: "Start at least 6 in 10 bullets with an action verb.",
      },
      { id: "live-links", max: W["live-links"], how: "Link a shipped project or product." },
      {
        id: "hard-skills",
        max: W["hard-skill-cap"],
        how: `List ${W["hard-skill-cap"] / W["hard-skill"]} hard skills.`,
      },
    ];
  return [];
};

/**
 * Round to one decimal place.
 * @param n - number to round
 * @returns the rounded number
 */
const round1 = (n: number) => Math.round(n * 10) / 10;

/**
 * Work out what stands between each score and its best: the lines that cost points and the
 * wins not yet earned in full. Read off the findings, so it always agrees with them. LARP
 * counts up, so its target is 0 and its lost points are the positive lines.
 * @param r - grade result
 * @param docType - resume or cv
 * @returns one path per score present, steps sorted by gain, empty when the score is already at its target
 */
export const pathTo100 = (r: GradeResult, docType: DocType): Path[] => {
  const keys: ScoreKey[] = ["ats", "professionalism", "personality", "hirability", "larp"];
  return keys.flatMap((key) => {
    const s = r[key];
    if (!s) return [];
    const larp = key === "larp";
    const target = larp ? 0 : 100;
    const scale = (s.start ?? BASE[key]) / BASE[key] || 1;
    const real = s.findings.filter((f) => f.id !== "capped");
    // LARP counts up, so its "lost points" are the positive lines.
    const steps: Step[] = real
      .filter((f) => (larp ? f.delta > 0 : f.delta < 0))
      .map((f) => ({ gain: Math.abs(f.delta), text: f.message, evidence: f.evidence, finding: f }));
    for (const w of wins(key, r, docType)) {
      const got = real.find((f) => f.id === w.id)?.delta ?? 0;
      const gap = round1(w.max * scale - got);
      if (gap >= 0.5)
        steps.push({
          gain: gap,
          text: w.how,
          evidence: got ? `${round1(got)} of ${round1(w.max * scale)} earned` : undefined,
        });
    }
    if (key === "professionalism" && !real.some((f) => f.id === "clean"))
      steps.push({
        gain: W.clean,
        text: "Clear every writing and format slip above for the clean bonus.",
      });
    if (s.score === target) return [{ key, score: s.score, target, steps: [] }];
    return [{ key, score: s.score, target, steps: steps.sort((a, b) => b.gain - a.gain) }];
  });
};
