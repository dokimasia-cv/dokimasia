/**
 * @file src/lib/oa/custom.ts
 * @desc Builds a practice brief from text the user pastes: detects topics and a time limit,
 *       then attaches generic ambiguities and decisions.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { BASE_DECISIONS, TOPIC_DECISIONS, type Topic, TRAPS } from "./pools";
import { fillBrief, type PoolText, type TextTree } from "./text";
import type { Brief, CustomFeature } from "./types";

export const CUSTOM_ID = "custom";

const PATTERNS: Record<Topic, RegExp> = {
  auth: /\b(auth|authenticat\w+|authori[sz]\w+|log[- ]?in|sign[- ]?(in|up)|register|registration|password|jwt|oauth|sessions?|protected routes?)\b/i,
  payments:
    /\b(pay(ment)?s?|checkout|stripe|paypal|billing|invoices?|cart|orders?|purchase|subscription)\b/i,
  search: /\b(search\w*|autocomplete|typeahead|fuzzy|full[- ]text)\b/i,
  "external-api":
    /\b(third[- ]party|external (api|service)|public api|api key|rate limits?|webhooks?|endpoint of|fetch(ed)? from|consume\w* (the|an|a) \w* ?api)\b|https?:\/\/api\./i,
  forms: /\b(forms?|validat\w+|inputs?|required fields?|multi[- ]step|wizard)\b/i,
  lists:
    /\b(lists?|data tables?|table of|filter\w*|sort\w*|paginat\w+|infinite scroll|catalog(ue)?|grid)\b/i,
  database:
    /\b(databases?|sql|postgres\w*|mysql|sqlite|mongo\w*|schema|migrations?|persist\w*|orm|crud)\b/i,
  deployment:
    /\b(deploy\w*|host(ed|ing)|live (url|link|demo)|public url|docker\w*|ci\/cd|vercel|netlify|heroku|kubernetes)\b/i,
};

/**
 * Pick which generic decision topics a pasted brief touches, by keyword, in a fixed order.
 * @param text - the pasted brief
 * @returns the matching topics
 */
export const detectTopics = (text: string): Topic[] => {
  return (Object.keys(PATTERNS) as Topic[]).filter((t) => PATTERNS[t].test(text));
};

/**
 * Read a time limit such as 3 hours, 90 minutes, 5 days, 1 week or 48h out of free text.
 * @param text - the pasted brief
 * @returns the limit in minutes, or undefined when none is found
 */
export const detectMinutes = (text: string): number | undefined => {
  const m = text.match(/(\d+(?:\.\d+)?)\s*[- ]?\s*(minutes?|mins?|hours?|hrs?|h|days?|weeks?)\b/i);
  if (!m) return undefined;
  const n = Number(m[1]);
  const unit = m[2].toLowerCase();
  const per = unit.startsWith("m")
    ? 1
    : unit.startsWith("h")
      ? 60
      : unit.startsWith("d")
        ? 1440
        : 10080;
  return Math.round(n * per) || undefined;
};

/**
 * Format a limit in minutes as a short label in minutes, hours or days.
 * @param minutes - the limit in minutes
 * @param units - the pool's unit labels, each with an {n}
 * @returns a label such as 90 min, 3 h or 2 days
 */
export const timeLabel = (
  minutes: number,
  units: { min: string; h: string; days: string },
): string => {
  if (minutes < 60) return units.min.replace("{n}", String(minutes));
  if (minutes < 1440) return units.h.replace("{n}", String(+(minutes / 60).toFixed(1)));
  return units.days.replace("{n}", String(+(minutes / 1440).toFixed(1)));
};

/** The fixed questions every pasted brief gets. */
const AMBIGUITIES = ["x-audience", "x-judged", "x-data", "x-limit", "x-stack", "x-ai"];

/**
 * Build a brief around pasted text. The user supplies the scope table, and the shared decision pools fill in the rest.
 * @param custom - the pasted title, text and time limit in minutes
 * @param features - the user's feature estimates, used as the scope
 * @param pool - the shared pool's text in the page's language
 * @returns a complete Brief
 */
export const buildCustomBrief = (
  custom: { title: string; text: string; minutes: number },
  features: CustomFeature[],
  pool: PoolText,
): Brief => {
  const topics = detectTopics(custom.text);
  const c = pool.custom;
  const brief = fillBrief(
    {
      id: CUSTOM_ID,
      track: "fullstack",
      level: "any",
      timeLimit: custom.minutes,
      ambiguities: AMBIGUITIES.map((id) => ({ id })),
      scope: features.map((f) => ({ id: f.id, hours: f.hours, tier: "should" })),
      decisions: [...BASE_DECISIONS, ...topics.map((t) => TOPIC_DECISIONS[t])],
      traps: [],
      poolTraps: Object.keys(TRAPS),
    },
    { ambiguities: c.ambiguities as TextTree },
    pool,
  );
  return {
    ...brief,
    title: custom.title || c.title,
    timeLabel: timeLabel(custom.minutes, c.time as { min: string; h: string; days: string }),
    summary: topics.length
      ? c.summary.replace("{topics}", topics.map((t) => pool.topics[t]).join(", "))
      : c.noTopics,
    stack: [],
    sections: [{ heading: c.section as string, body: custom.text }],
    deliverables: [],
    criteria: [],
    aiPolicy: c.aiPolicy as string,
    sourcePattern: c.sourcePattern as string,
    scopeNote: c.scopeNote as string,
    scope: brief.scope.map((s) => ({
      ...s,
      feature: features.find((f) => f.id === s.id)?.feature ?? "",
      why: "",
    })),
  };
};
