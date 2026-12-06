/**
 * @file src/lib/behavioral/check.ts
 * @desc Scores a typed behavioral answer without a model: length, first person, a
 *       result, learning and scope for the level. Checks that research only supports as
 *       judgment calls carry no points.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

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
  const add = (id: string, delta: number, msg: string, ev?: string) =>
    out.push(finding(id, delta, msg, ev));
  if (n < 20)
    return {
      score: 0,
      findings: [finding("empty", 0, "Write the answer as you would say it, then check it.")],
      words: n,
      minutes,
    };

  const spoken = `${n} words, about ${minutes < 1 ? "under a minute" : `${Math.round(minutes * 2) / 2} min`} spoken`;
  if (n < 200)
    add(
      "short",
      -8,
      "Short for a story: there is little room for what you did and how it ended.",
      spoken,
    );
  else if (n > 450)
    add(
      "long",
      -6,
      "Long. Past about three minutes the interviewer cannot dig in, and most of the round is follow-ups.",
      spoken,
    );
  else
    add(
      "length",
      n >= 250 && n <= 400 ? 5 : 2,
      "A length you can say in two to three minutes.",
      spoken,
    );

  const self = count(text, SELF);
  const team = count(text, TEAM);
  if (self + team >= 4 && self / (self + team) < 0.5)
    add(
      "we",
      -8,
      'Mostly "we". The interviewer is hiring you, so say what you did yourself. Use "we" for the team\'s result.',
      `I ${self} times, we ${team} times`,
    );
  else if (self) add("self", 4, "Says what you did yourself.", `I ${self} times, we ${team} times`);

  const tail = all.slice(Math.floor(n * (2 / 3))).join(" ");
  if (NUMBER.test(tail)) add("result", 8, "Ends on a result with a number in it.");
  else
    add(
      "no-result",
      -10,
      "No number near the end. Say how it turned out: time saved, errors cut, users, money, a date you hit.",
    );

  const hypo = text.match(HYPOTHETICAL) ?? [];
  if (hypo.length >= 2)
    add(
      "hypothetical",
      -10,
      "Sounds like what you would do, not what you did. Behavioral questions ask about one real time.",
      [...new Set(hypo.map((h) => h.toLowerCase()))].join(", "),
    );

  const learned = LEARNING.test(tail);
  const needsLearning = opts.theme === "failure" || opts.theme === "feedback";
  if (needsLearning) {
    if (learned) add("learning", 6, "Says what you do differently since.");
    else
      add(
        "no-learning",
        -8,
        "This question asks what you learned. End with what you do differently now, with an example.",
      );
  } else if (learned) add("learning", 2, "Ends with what you took from it.");

  if (opts.level === "staff" && !ORG_SCOPE.test(text))
    add(
      "scope",
      -6,
      "Staff answers reach past one team. Nothing here mentions other teams or the org.",
    );
  else if (opts.level === "senior" && !TEAM_SCOPE.test(text))
    add(
      "scope",
      -6,
      "Senior answers reach the whole team. Nothing here says how many people it touched.",
    );
  else if (opts.level === "senior" || opts.level === "staff")
    add("scope", 4, `The scope fits a ${opts.level} answer.`);

  // Judgment calls with no study behind the cut-off: shown, not scored.
  const hedges = text.match(HEDGE) ?? [];
  if ((hedges.length / n) * 100 > 3)
    add(
      "hedging",
      0,
      "A lot of hedging. Said aloud, it sounds unsure of your own story.",
      [...new Set(hedges.map((h) => h.toLowerCase()))].join(", "),
    );
  const blame = text.match(BLAME) ?? [];
  if (blame.length)
    add(
      "blame",
      0,
      "Watch the blame. Describe what the other person wanted, then what you did.",
      [...new Set(blame.map((h) => h.toLowerCase()))].join(", "),
    );

  return {
    score: toScore(50 + out.reduce((s, f) => s + f.delta, 0)),
    findings: out,
    words: n,
    minutes,
  };
};
