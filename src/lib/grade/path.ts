/**
 * @file src/lib/grade/path.ts
 * @desc Works out what stands between each score and its best, from the lost points in the

 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { type Msg, msg } from "@/i18n/msg";
import type { DocType } from "../resume/types";
import { OFF, PROFILE_MAX } from "./field";
import type { Finding, GradeResult, ScoreKey } from "./types";
import { BASE } from "./types";
import { W } from "./weights";

// What stands between each score and its best: the lines that cost points, and the
// wins not yet earned in full. Read off the findings, so it always agrees with them.

export type Step = {
  /** Points the score would gain, already scaled like the findings. */
  gain: number;
  text: Finding["message"];
  evidence?: Msg | string;
  /** A finding to fix or jump from, when the step is a lost point. */
  finding?: Finding;
};

export type Path = { key: ScoreKey; score: number; target: number; steps: Step[] };

type Win = { id: string; max: number; how: Msg };

/**
 * Say whether the student route applies: a student or new grad outside the general field.
 * @param r - grade result
 * @returns true when roles can stand in for projects
 */
const student = (r: GradeResult) =>
  (r.stage === "student" || r.stage === "new-grad") && r.field !== "general";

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
        how: msg("grade.path.wins.email-own-domain"),
      },
      {
        id: "email-matches-site",
        max: W["email-matches-site"],
        how: msg("grade.path.wins.email-matches-site"),
      },
      { id: "location", max: W.location, how: msg("grade.path.wins.location") },
      { id: "website", max: W.website, how: msg("grade.path.wins.website") },
      {
        id: "profiles",
        max: PROFILE_MAX[r.field] * W.profile,
        how: msg(`grade.path.wins.profiles.${r.field}`),
      },
    ];
  if (key === "personality") {
    const summary = docType === "cv" || r.stage === "changer";
    return [
      { id: "label", max: W.label, how: msg("grade.path.wins.label") },
      {
        id: "projects",
        max: 3 * W.project,
        how: msg(student(r) ? "grade.path.wins.projects-student" : "grade.path.wins.projects"),
      },
      { id: "links", max: W.links, how: msg("grade.path.wins.links") },
      ...(r.field === "general"
        ? [
            {
              id: "volunteer-role",
              max: W["volunteer-role"],
              how: msg("grade.path.wins.volunteer-role"),
            },
            {
              id: "leadership-role",
              max: W["leadership-role"],
              how: msg("grade.path.wins.leadership-role"),
            },
          ]
        : []),
      ...(summary
        ? [
            { id: "summary", max: W.summary, how: msg("grade.path.wins.summary") },
            {
              id: "summary-concrete",
              max: W["summary-concrete"],
              how: msg("grade.path.wins.summary-concrete"),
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
        how: msg("grade.path.wins.xyz"),
      },
      {
        id: "real-figures",
        max: W["real-figures-cap"] * (r.early ? W["early-multiplier"] : 1),
        how: msg("grade.path.wins.real-figures"),
      },
      {
        id: "action-verbs",
        max: W["action-verbs"],
        how: msg("grade.path.wins.action-verbs"),
      },
      { id: "live-links", max: W["live-links"], how: msg("grade.path.wins.live-links") },
      {
        id: "hard-skills",
        max: W["hard-skill-cap"],
        how: msg("grade.path.wins.hard-skills", { n: W["hard-skill-cap"] / W["hard-skill"] }),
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
    for (const w of wins(key, r, docType).filter((w) => !OFF[r.field].has(w.id))) {
      // A student's roles top up projects and links: count them against the projects win.
      // What spills past the projects win covers links.
      const roles = real.find((f) => f.id === "student-roles")?.delta ?? 0;
      const own = real.find((f) => f.id === w.id)?.delta ?? 0;
      const projects = real.find((f) => f.id === "projects")?.delta ?? 0;
      const room = 3 * W.project * scale - projects;
      const got =
        own +
        (w.id === "projects"
          ? Math.min(roles, room)
          : w.id === "links"
            ? Math.max(0, roles - room)
            : 0);
      const gap = round1(w.max * scale - got);
      if (gap < 0.5) continue;
      // Say how many bullets still need a number and a method, with an example, rather than
      // a points tally.
      if (w.id === "xyz") {
        const n = Math.ceil(gap / scale / W.xyz);
        steps.push({
          gain: gap,
          text: msg("grade.path.wins.xyz", { n }),
          evidence: msg("grade.path.xyzExample"),
        });
      } else steps.push({ gain: gap, text: w.how });
    }
    if (key === "professionalism" && !real.some((f) => f.id === "clean"))
      steps.push({
        gain: W.clean,
        text: msg("grade.path.clean"),
      });
    if (s.score === target) return [{ key, score: s.score, target, steps: [] }];
    return [{ key, score: s.score, target, steps: steps.sort((a, b) => b.gain - a.gain) }];
  });
};
