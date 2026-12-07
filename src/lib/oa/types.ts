/**
 * @file src/lib/oa/types.ts
 * @desc Types and constant lists for practice briefs, scope, decisions, rubric items and
 *       saved attempts.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import type { Msg } from "@/i18n/msg";

export type Track = "frontend" | "backend" | "fullstack" | "data" | "mobile" | "devops" | "algo";
export type Level = "intern" | "junior" | "mid" | "senior" | "any";
export type Tier = "must" | "should" | "cut";

export const TRACKS: Track[] = [
  "frontend",
  "backend",
  "fullstack",
  "data",
  "mobile",
  "devops",
  "algo",
];
export const LEVELS: Level[] = ["intern", "junior", "mid", "senior", "any"];
export const TIERS: Tier[] = ["must", "should", "cut"];

/** Something the brief leaves open. */
export type Ambiguity = {
  id: string;
  question: string;
  why: string;
  /** What a strong candidate does: ask, or state the assumption in the README. */
  strong: string;
};

export type ScopeItem = {
  id: string;
  feature: string;
  /** Rough effort in hours for someone at the brief's level. */
  hours: number;
  tier: Tier;
  why: string;
};

export type Option = {
  id: string;
  label: string;
  /** When this option fits. */
  when: string;
  cost: string;
  /** What a reviewer reads into it. */
  signals: string;
  edge: string;
};

export type Decision = {
  id: string;
  question: string;
  options: Option[];
  /** What an interviewer asks next, whichever option was picked. */
  followUp: string;
};

export type Trap = { id: string; text: string; fix: string };

export type RubricGroup =
  | "correctness"
  | "code quality"
  | "error and loading states"
  | "tests"
  | "readme and setup"
  | "security"
  | "accessibility"
  | "deliverables";

export const RUBRIC_GROUPS: RubricGroup[] = [
  "correctness",
  "code quality",
  "error and loading states",
  "tests",
  "readme and setup",
  "security",
  "accessibility",
  "deliverables",
];

export type RubricItem = { id: string; group: RubricGroup; text: string; weight: number };

export type ExplainQuestion = { id: string; question: string; covers: string };

export type Section = { heading: string; body?: string; items?: string[] };

export type Brief = {
  id: string;
  title: string;
  track: Track;
  level: Level;
  /** Minutes. */
  timeLimit: number;
  timeLabel: string;
  summary: string;
  stack: string[];
  sections: Section[];
  deliverables: string[];
  criteria: string[];
  aiPolicy: string;
  /** Where the pattern comes from, without naming anyone. */
  sourcePattern: string;
  ambiguities: Ambiguity[];
  scope: ScopeItem[];
  /** A line from the brief that should steer scoping. */
  scopeNote?: string;
  decisions: Decision[];
  traps: Trap[];
  rubric: RubricItem[];
  explain: ExplainQuestion[];
  links?: { label: string; href: string }[];
};

/** What a brief file writes. Pools are merged in by `define`. */
/**
 * A brief without its text: ids, numbers and order. The text lives in
 * `messages/<locale>/briefs/<id>.json`, keyed the same way, and `fillBrief` joins the two.
 */
export type BriefShape = Pick<Brief, "id" | "track" | "level" | "timeLimit"> & {
  ambiguities: { id: string }[];
  scope: Pick<ScopeItem, "id" | "hours" | "tier">[];
  decisions: DecisionShape[];
  traps: { id: string }[];
  /** Ids from the generic trap pool that apply. */
  poolTraps?: string[];
  rubric?: Pick<RubricItem, "id" | "group" | "weight">[];
  explain?: { id: string }[];
  links?: { href: string }[];
};

/** A decision without its text. */
export type DecisionShape = { id: string; options: { id: string }[] };

/** What the brief list shows of a brief, so the list page does not ship every brief in full. */
export type BriefCard = Pick<
  Brief,
  "id" | "title" | "summary" | "track" | "level" | "timeLimit" | "timeLabel"
> & { decisions: number; ambiguities: number };

export type TimerState = { running: boolean; startedAt: number | null; elapsed: number };
export type Phase = { id: string; name: string; share: number };

export type ScopeChoice = { tier?: Tier; why: string };
export type DecisionAnswer = { pick?: string; why: string; revealed: boolean; followUp: string };
export type ExplainAnswer = { answer: string; revealed: boolean };
export type CustomFeature = { id: string; feature: string; hours: number };
export type Finding = { id: string; delta: number; message: Msg | string; evidence?: Msg | string };

export type Attempt = {
  id: string;
  briefId: string;
  createdAt: number;
  updatedAt: number;
  stage: number;
  /** Set for "paste your own brief" attempts. */
  custom?: { title: string; text: string; minutes: number };
  customScope: CustomFeature[];
  assumptions: string;
  assumptionsRevealed: boolean;
  /** Ambiguity ids the user says they had spotted. */
  spotted: Record<string, boolean>;
  scope: Record<string, ScopeChoice>;
  scopeRevealed: boolean;
  decisions: Record<string, DecisionAnswer>;
  built: Record<string, boolean>;
  traps: Record<string, boolean>;
  rubric: Record<string, boolean>;
  explain: Record<string, ExplainAnswer>;
  timer: TimerState;
  phases: Phase[];
  repo?: { url: string; checkedAt: number; findings: Finding[] };
  /** Cached for the attempt list. */
  readiness: number;
};
