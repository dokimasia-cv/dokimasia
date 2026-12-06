/**
 * @file src/lib/behavioral/stories.ts
 * @desc The STAR story model for behavioral prep: finding resume bullets that could
 *       become stories, splitting a bullet into action and result, and drafting an
 *       answer from a story's fields.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { Resume } from "../resume/types";
import type { ThemeId } from "./questions";

export type Story = {
  id: string;
  title: string;
  situation: string;
  task: string;
  action: string;
  result: string;
  learning: string;
  themes: ThemeId[];
  updatedAt: number;
};

export const STAR = [
  { key: "situation", label: "situation", hint: "Where, when, what was at stake. Two sentences." },
  { key: "task", label: "task", hint: "What you were responsible for." },
  { key: "action", label: "action", hint: 'What you did, in order. Most of the answer. Say "I".' },
  { key: "result", label: "result", hint: "How it turned out, with a number." },
  { key: "learning", label: "learning", hint: "What you do differently since." },
] as const;

export type StoryIdea = { title: string; bullet: string; themes: ThemeId[] };

// Words in a resume bullet that hint at which questions its story could answer.
const HINTS: [ThemeId, RegExp][] = [
  ["conflict", /\b(disagree\w*|conflict|negotiat\w*|align\w*|push(ed)? back|debate\w*)\b/i],
  ["failure", /\b(outage|incident|rollback|post-?mortem|recover\w*|mistake|bug|regression)\b/i],
  ["deadline", /\b(deadline|launch\w*|ahead of schedule|in \d+ (days|weeks)|on time|crunch)\b/i],
  [
    "ambiguity",
    /\b(from scratch|greenfield|prototyp\w*|first|designed|architected|research\w*|proposed)\b/i,
  ],
  [
    "ownership",
    /\b(owned|took over|on-?call|root cause|debug\w*|fixed|migrat\w*|automat\w*|volunteer\w*)\b/i,
  ],
  [
    "impact",
    /\d+\s*(%|x\b|ms\b|k\b|hours?|users|customers|requests)|\$\d|\b(optimi[sz]ed|improved|reduced|increased|won|shipped|launched|built|cut)\b/i,
  ],
  [
    "influence",
    /\b(led|mentor\w*|cross-?team|stakeholders?|trained|onboard\w*|convinced|advocat\w*|coordinat\w*)\b/i,
  ],
  ["feedback", /\b(review\w*|feedback|mentor\w*|coached)\b/i],
];

/**
 * Find the themes whose keyword hints appear in a piece of text.
 * @param text - resume bullet or story text
 * @returns the matching theme ids
 */
export const themesOf = (text: string): ThemeId[] =>
  HINTS.filter(([, re]) => re.test(text)).map(([t]) => t);

/**
 * Pick the resume bullets most likely to hold a story: ones that hint at a theme, numbers first.
 * @param resume - the resume to read bullets from
 * @param max - most ideas to return
 * @returns ideas ordered best first
 */
export const storyIdeas = (resume: Resume, max = 8): StoryIdea[] => {
  const ideas: (StoryIdea & { rank: number })[] = [];
  const take = (title: string, bullets: string[] | undefined) => {
    for (const bullet of bullets ?? []) {
      if (bullet.split(/\s+/).length < 5) continue;
      // Any bullet with an action can be told as a project story.
      const themes = themesOf(bullet);
      if (!themes.length) themes.push("impact");
      ideas.push({ title, bullet, themes, rank: themes.length + (/\d/.test(bullet) ? 2 : 0) });
    }
  };
  for (const w of resume.work ?? [])
    take([w.position, w.name].filter(Boolean).join(" at ") || "work", w.highlights);
  for (const p of resume.projects ?? []) take(p.name || "project", p.highlights);
  for (const v of resume.volunteer ?? [])
    take([v.position, v.organization].filter(Boolean).join(" at ") || "volunteering", v.highlights);
  return ideas
    .sort((a, b) => b.rank - a.rank)
    .slice(0, max)
    .map(({ title, bullet, themes }) => ({ title, bullet, themes }));
};

// "Cut deploys from 40 to 8 minutes by moving CI to a build cache" -> what was done
// and what came of it. Splits at the first "by / resulting in / leading to / saving..."
// when one side carries a number; otherwise the whole bullet is the result.
const SPLIT =
  /,?\s+(?:by|through|via|resulting in|leading to|which|saving|cutting|reducing|increasing|so that)\s+/i;
/**
 * Split a bullet such as "Cut deploys from 40 to 8 minutes by moving CI to a build cache" into what was done and what came of it. It splits at the first connector like "by" or "resulting in"; with none, the whole bullet is the result.
 * @param bullet - resume bullet text
 * @returns the action and the result
 */
export const splitBullet = (bullet: string): { action: string; result: string } => {
  const m = bullet.match(SPLIT);
  if (!m || m.index === undefined) return { action: "", result: bullet };
  const head = bullet.slice(0, m.index).trim();
  const tail = bullet.slice(m.index + m[0].length).trim();
  const joiner = m[0].trim().replace(/^,\s*/, "").toLowerCase();
  // "Built X by doing Y": the method (Y) is the action, the outcome (X) the result.
  if (joiner === "by" || joiner === "through" || joiner === "via")
    return { action: tail, result: head };
  return { action: head, result: `${joiner} ${tail}` };
};

/**
 * Create an empty story, prefilled from an idea when one is given.
 * @param idea - resume bullet idea to start from
 * @returns the new story
 */
export const newStory = (idea?: StoryIdea): Story => {
  const split = idea ? splitBullet(idea.bullet) : { action: "", result: "" };
  return {
    id: crypto.randomUUID(),
    title: idea ? idea.title : "new story",
    situation: "",
    task: "",
    action: split.action,
    result: split.result,
    learning: "",
    themes: idea?.themes.slice(0, 3) ?? [],
    updatedAt: Date.now(),
  };
};

/**
 * Join a story's fields into one answer to start from.
 * @param s - the story
 * @returns the non-empty fields separated by blank lines
 */
export const draftFrom = (s: Story) =>
  [s.situation, s.task, s.action, s.result, s.learning]
    .map((x) => x.trim())
    .filter(Boolean)
    .join("\n\n");
