/**
 * @file src/lib/behavioral/check.ts
 * @desc Scores a typed behavioral answer without a model: length, first person, a
 *       result, learning and scope for the level. Checks that research only supports as
 *       judgment calls carry no points.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { type Msg, msg } from "@/i18n/msg";
import { toScore } from "@/lib/utils/number";
import { finding } from "../grade/rules/types";
import type { Finding, Score } from "../grade/types";
import type { Level, ThemeId } from "./questions";

// Checks a typed answer to a behavioral question without a model. Each check says how
// well it is sourced: the ones the research only supports as a judgment call carry no points.

/** Words a minute for a prepared spoken answer. Deliberate speech runs ~150, chat ~196. */
export const WPM = 140;

export type AnswerCheck = Score & { words: number; minutes: number };

/**
 * Count regex matches in a text.
 * @param text - text to search
 * @param re - global pattern to count
 * @returns the number of matches
 */
const count = (text: string, re: RegExp) => (text.match(re) ?? []).length;

const SELF = /\b(i|me|my|myself|i'm|i've|i'd)\b/gi;
const TEAM = /\b(we|us|our|ours|ourselves|we're|we've)\b/gi;
const NUMBER = /\d|\b(half|double[ds]?|twice|tripled?|tenfold|zero)\b/i;
const HYPOTHETICAL =
  /\b(i would|i'd|i usually|usually i|i always|i tend to|in general|typically i|i try to)\b/gi;
const LEARNING =
  /\b(learned|learnt|lesson|next time|since then|now i|taught me|do differently|changed how i|i still)\b/i;
const HEDGE = /\b(kind of|sort of|maybe|i think|i guess|probably|basically|i feel like)\b/gi;
const BLAME =
  /\b(their fault|his fault|her fault|incompetent|lazy|didn't care|refused to listen|blamed|clueless)\b/gi;
// Whole team or more: the level Meta expects of a senior engineer.
const TEAM_SCOPE =
  /\b(team|teams|org|organization|company|stakeholders?|(\d+|three|four|five|six|several)\s+(people|engineers|developers|devs|teammates))\b/i;
// More than one team: what staff needs.
const ORG_SCOPE =
  /\b(teams|org|organization|cross-team|departments?|company-wide|(\d+|two|three|four|several)\s+teams)\b/i;

/**
 * Words in an answer: runs between spaces with at least one letter or digit.
 * @param text - the answer
 */
export const answerWords = (text: string): string[] =>
  text.split(/\s+/).filter((w) => /[a-z0-9]/i.test(w));

/**
 * Check a typed answer to a behavioral question against the scoring rules and report findings, a score, word count and spoken length.
 * @param text - the answer as typed
 * @param opts - the question's theme and the candidate's level
 * @returns the score, findings, word count and minutes spoken
 */
export const checkAnswer = (text: string, opts: { theme: ThemeId; level: Level }): AnswerCheck => {
  const all = answerWords(text);
  const n = all.length;
  const minutes = n / WPM;
  const out: Finding[] = [];
  const add = (id: string, delta: number, text: Msg, ev?: Msg | string) =>
    out.push(finding(id, delta, text, ev));
  if (n < 20)
    return {
      score: 0,
      findings: [finding("empty", 0, msg("behavioral.check.empty"))],
      words: n,
      minutes,
    };

  const spoken = msg("behavioral.check.spoken", {
    n,
    min: minutes < 1 ? 0 : Math.round(minutes * 2) / 2,
  });
  if (n < 200) add("short", -8, msg("behavioral.check.short"), spoken);
  else if (n > 450) add("long", -6, msg("behavioral.check.long"), spoken);
  else add("length", n >= 250 && n <= 400 ? 5 : 2, msg("behavioral.check.length"), spoken);

  const self = count(text, SELF);
  const team = count(text, TEAM);
  if (self + team >= 4 && self / (self + team) < 0.5)
    add("we", -8, msg("behavioral.check.we"), msg("behavioral.check.counts", { self, team }));
  else if (self)
    add("self", 4, msg("behavioral.check.self"), msg("behavioral.check.counts", { self, team }));

  const tail = all.slice(Math.floor(n * (2 / 3))).join(" ");
  if (NUMBER.test(tail)) add("result", 8, msg("behavioral.check.result"));
  else add("no-result", -10, msg("behavioral.check.noResult"));

  const hypo = text.match(HYPOTHETICAL) ?? [];
  if (hypo.length >= 2)
    add(
      "hypothetical",
      -10,
      msg("behavioral.check.hypothetical"),
      [...new Set(hypo.map((h) => h.toLowerCase()))].join(", "),
    );

  const learned = LEARNING.test(tail);
  const needsLearning = opts.theme === "failure" || opts.theme === "feedback";
  if (needsLearning) {
    if (learned) add("learning", 6, msg("behavioral.check.learning"));
    else add("no-learning", -8, msg("behavioral.check.noLearning"));
  } else if (learned) add("learning", 2, msg("behavioral.check.tookFrom"));

  if (opts.level === "staff" && !ORG_SCOPE.test(text))
    add("scope", -6, msg("behavioral.check.scopeStaff"));
  else if (opts.level === "senior" && !TEAM_SCOPE.test(text))
    add("scope", -6, msg("behavioral.check.scopeSenior"));
  else if (opts.level === "senior" || opts.level === "staff")
    add("scope", 4, msg("behavioral.check.scopeFits", { level: opts.level }));

  // Judgment calls with no study behind the cut-off: shown, not scored.
  const hedges = text.match(HEDGE) ?? [];
  if ((hedges.length / n) * 100 > 3)
    add(
      "hedging",
      0,
      msg("behavioral.check.hedging"),
      [...new Set(hedges.map((h) => h.toLowerCase()))].join(", "),
    );
  const blame = text.match(BLAME) ?? [];
  if (blame.length)
    add(
      "blame",
      0,
      msg("behavioral.check.blame"),
      [...new Set(blame.map((h) => h.toLowerCase()))].join(", "),
    );

  return {
    score: toScore(50 + out.reduce((s, f) => s + f.delta, 0)),
    findings: out,
    words: n,
    minutes,
  };
};
