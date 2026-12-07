/**
 * @file src/lib/letter/grade.ts
 * @desc Grades a cover letter against the job it is for and the resume it goes with,
 *       without a model.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { type Msg, msg } from "@/i18n/msg";
import { toScore } from "@/lib/utils/number";
import { buildContext } from "../grade/context";
import { finding } from "../grade/rules/types";
import { covers, SKILLS } from "../grade/skills";
import { typos } from "../grade/spelling";
import { BUZZWORDS, QUANTIFIED, wordCount } from "../grade/text";
import type { Finding, Score, SpellCheck } from "../grade/types";
import { skillCredit } from "../jobs/match";
import type { JobTarget } from "../jobs/types";
import { detectLanguage } from "../lang";
import type { Resume } from "../resume/types";
import { BLANK } from "./draft";

const OPENERS = [
  /\bI am writing to (?:apply|express)\b/i,
  /\bto whom it may concern\b/i,
  /\bdear sir(?: or madam|\/madam)?\b/i,
  /\bdear hiring manager\b/i,
  /\bplease accept (?:this|my) (?:letter|application)\b/i,
];
const ASK = /\b(?:interview|talk|chat|call|conversation|speak|discuss|meet)\b/i;
const HARD = SKILLS.filter((s) => s.kind === "hard");

/**
 * Split text into sentences and lines, dropping fragments of two words or fewer.
 * @param t - letter text
 * @returns the sentences
 */
const sentences = (t: string) =>
  t
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => wordCount(s) > 2);
/**
 * Split text into lowercase words, ignoring bold markers.
 * @param t - text
 * @returns the words
 */
const wordsOf = (t: string) =>
  t
    .toLowerCase()
    .replace(/\*\*/g, "")
    .match(/[\p{L}\p{N}']+/gu) ?? [];

/**
 * Measure how much of the letter is copied from the resume: the share of its words inside a six-word run that also appears in the resume.
 * @param text - the letter
 * @param resume - the resume to compare with
 * @returns a share from 0 to 1
 */
const copiedShare = (text: string, resume: Resume): number => {
  const runs = new Set<string>();
  const lines = [
    ...(resume.work ?? []).flatMap((w) => [w.summary ?? "", ...(w.highlights ?? [])]),
    ...(resume.projects ?? []).flatMap((p) => p.highlights ?? []),
    resume.basics.summary ?? "",
  ];
  for (const l of lines) {
    const w = wordsOf(l);
    for (let i = 0; i + 6 <= w.length; i++) runs.add(w.slice(i, i + 6).join(" "));
  }
  const w = wordsOf(text);
  const hit = new Array<boolean>(w.length).fill(false);
  for (let i = 0; i + 6 <= w.length; i++)
    if (runs.has(w.slice(i, i + 6).join(" "))) hit.fill(true, i, i + 6);
  return w.length ? hit.filter(Boolean).length / w.length : 0;
};

/** Grades a cover letter against the job it is for and the resume it goes with. Base 50. */
export const gradeLetter = (
  text: string,
  resume: Resume,
  job: JobTarget,
  spell?: SpellCheck,
): Score => {
  const out: Finding[] = [];
  const add = (id: string, delta: number, text: Msg, ev?: Msg | string) =>
    out.push(finding(id, delta, text, ev));
  const n = wordCount(text);
  if (!n) return { score: 0, findings: [], start: 50 };
  const ctx = buildContext(resume, { region: "us", docType: "resume" });
  const all = sentences(text);
  // Openers, buzzwords, "I" starts, the closing ask and spelling read English words.
  const lang = detectLanguage(text);
  const english = lang === "en";
  if (!english)
    add(
      "language",
      0,
      msg("letter.check.language", { language: msg(`rules.language.names.${lang}`) }),
    );

  const blanks = text.match(BLANK) ?? [];
  if (blanks.length) add("blank", -10, msg("letter.check.blank"), blanks.join("  "));

  if (job.company) {
    if (text.toLowerCase().includes(job.company.toLowerCase()))
      add("company", 6, msg("letter.check.company"));
    else add("no-company", -10, msg("letter.check.noCompany", { company: job.company }));
  }
  const role = job.title.replace(/\s*[(,–-].*$/, "").trim();
  if (role) {
    if (text.toLowerCase().includes(role.toLowerCase()))
      add("role", 4, msg("letter.check.role"), role);
    else add("no-role", -6, msg("letter.check.noRole"), role);
  }

  const shown = job.req.required.filter((s) => skillCredit(ctx, s).credit > 0);
  if (shown.length) {
    const named = shown.filter((s) => covers(text, s).hit);
    const missing = shown.filter((s) => !named.includes(s));
    const pts = Math.round((12 * Math.min(named.length, 3)) / Math.min(shown.length, 3));
    add(
      "skills",
      pts,
      named.length ? msg("letter.check.skills") : msg("letter.check.noSkills"),
      named.length ? named.join(", ") : missing.slice(0, 5).join(", "),
    );
  }

  // Canonical names only: aliases like "next" or "node" are everyday words in prose.
  const says = (name: string) =>
    new RegExp(
      `(?<![\\w+#])${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w+#])`,
      name.length <= 3 ? "" : "i",
    ).test(text);
  const claimed = HARD.filter((s) => says(s.name) && skillCredit(ctx, s.name).credit === 0).map(
    (s) => s.name,
  );
  if (claimed.length)
    add(
      "unbacked",
      -Math.min(claimed.length * 4, 12),
      msg("letter.check.unbacked"),
      claimed.join(", "),
    );

  const NUM = (s: string) =>
    QUANTIFIED.test(s) ||
    /\b\d+\s+(?:days?|weeks?|months?|hours?|minutes?|seconds?|people|engineers|services|teams?)\b/i.test(
      s,
    );
  if (NUM(text)) add("numbers", 6, msg("letter.check.numbers"), all.find(NUM));
  else add("no-numbers", -3, msg("letter.check.noNumbers"));

  if (n < 150)
    add("short", -8, msg("letter.check.short"), msg("letter.check.shortEvidence", { n: n }));
  else if (n > 500)
    add("long", -8, msg("letter.check.long"), msg("letter.check.longEvidence", { n: n }));
  else if (n >= 250 && n <= 400)
    add("length", 4, msg("letter.check.length"), msg("letter.check.lengthEvidence", { n: n }));
  else
    add(
      "length-ok",
      0,
      msg("letter.check.lengthOk"),
      msg("letter.check.lengthOkEvidence", { n: n }),
    );

  for (const re of english ? OPENERS : []) {
    const hit = all.find((s) => re.test(s));
    if (hit) add("generic", -4, msg("letter.check.generic"), hit);
  }
  const buzz = (english ? BUZZWORDS : []).filter((b) =>
    new RegExp(`\\b${b.replace(/[-\s]/g, "[-\\s]?")}\\b`, "i").test(text),
  );
  if (buzz.length)
    add("buzzwords", -Math.min(buzz.length * 2, 8), msg("letter.check.buzzwords"), buzz.join(", "));

  const copied = copiedShare(text, resume);
  if (copied > 0.5)
    add(
      "copied",
      -6,
      msg("letter.check.copied"),
      msg("letter.check.copiedEvidence", { pct: Math.round(copied * 100) }),
    );

  const iStarts = all.filter((s) => /^I\b/.test(s));
  if (english && all.length >= 5 && iStarts.length / all.length > 0.4)
    add(
      "i-starts",
      -3,
      msg("letter.check.iStarts"),
      msg("letter.check.iStartsEvidence", { n: iStarts.length, total: all.length }),
    );

  const tail = text
    .split(/\n\s*\n/)
    .slice(-2)
    .join(" ");
  if (english) {
    if (ASK.test(tail)) add("ask", 3, msg("letter.check.ask"));
    else add("no-ask", -2, msg("letter.check.noAsk"));
  }

  if (spell && english) {
    const wrong = typos(text.replace(BLANK, " "), spell);
    if (wrong.length)
      add(
        "spelling",
        -Math.min(wrong.length * 3, 12),
        msg("letter.check.spelling"),
        wrong.slice(0, 8).join(", "),
      );
  }

  const sum = 50 + out.reduce((s, f) => s + f.delta, 0);
  if (toScore(sum) !== sum)
    add("capped", toScore(sum) - sum, msg("letter.check.capped", { cap: toScore(sum), sum }));
  return { score: toScore(sum), findings: out, start: 50 };
};
