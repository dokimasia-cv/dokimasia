/**
 * @file src/lib/oa/custom.ts
 * @desc Builds a practice brief from text the user pastes: detects topics and a time limit,
 *       then attaches generic ambiguities and decisions.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { BASE_DECISIONS, define, TOPIC_DECISIONS, TOPIC_LABEL, type Topic, TRAPS } from "./pools";
import type { Brief, CustomFeature, ScopeItem } from "./types";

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
 * @returns a label such as 90 min, 3 h or 2 days
 */
export const timeLabel = (minutes: number): string => {
  if (minutes < 60) return `${minutes} min`;
  if (minutes < 1440) return `${+(minutes / 60).toFixed(1)} h`;
  return `${+(minutes / 1440).toFixed(1)} days`;
};

/**
 * Build a brief around pasted text. The user supplies the scope table, and the shared decision pools fill in the rest.
 * @param custom - the pasted title, text and time limit in minutes
 * @param features - the user's feature estimates, used as the scope
 * @returns a complete Brief
 */
export const buildCustomBrief = (
  custom: { title: string; text: string; minutes: number },
  features: CustomFeature[] = [],
): Brief => {
  const topics = detectTopics(custom.text);
  const scope: ScopeItem[] = features.map((f) => ({
    id: f.id,
    feature: f.feature,
    hours: f.hours,
    tier: "should",
    why: "",
  }));
  return define({
    id: CUSTOM_ID,
    title: custom.title || "Your brief",
    track: "fullstack",
    level: "any",
    timeLimit: custom.minutes,
    timeLabel: timeLabel(custom.minutes),
    summary: topics.length
      ? `Detected topics: ${topics.map((t) => TOPIC_LABEL[t]).join(", ")}.`
      : "No specific topics detected. You get the general decisions.",
    stack: [],
    sections: [{ heading: "Brief", body: custom.text }],
    deliverables: [],
    criteria: [],
    aiPolicy:
      "Read the brief for its AI policy. If it has none, ask, or state your assumption in the README.",
    sourcePattern: "Pasted by you. It stays in this browser.",
    scopeNote:
      "List every feature the brief asks for, estimate each, and sort them against the time limit. We have no reference answer for a pasted brief, so the comparison is against your own budget.",
    ambiguities: [
      {
        id: "x-audience",
        question: "Who uses this, and what is the one flow they must complete?",
        why: "Vague briefs rarely say. The main flow decides what must work and what can be thin.",
        strong:
          "Writes the main flow in one sentence at the top of the README and builds that first.",
      },
      {
        id: "x-judged",
        question: "What is judged, and what is explicitly not?",
        why: "Time spent on an unjudged area is lost.",
        strong:
          "Quotes the criteria, and where there are none, asks. Otherwise assumes correctness, structure, tests and README, in that order.",
      },
      {
        id: "x-data",
        question: "Where does the data come from, and how much of it is there?",
        why: "Ten rows and ten thousand rows need different lists, searches and queries.",
        strong: "States the assumed size and seeds enough data to show the design holds.",
      },
      {
        id: "x-limit",
        question: "Is the time limit hard or a guide, and when does the clock start?",
        why: "Overrunning an honour-system limit is visible in commit timestamps.",
        strong: "Stays inside it, or says exactly how long it took.",
      },
      {
        id: "x-stack",
        question: "Is the stack fixed, preferred or free?",
        why: "Picking outside a preferred stack costs points unless you say why.",
        strong: "Uses the team's stack when able. Otherwise explains the choice in one line.",
      },
      {
        id: "x-ai",
        question: "Are AI tools allowed, and must their use be disclosed?",
        why: "Policies range from forbidden to required with logs.",
        strong:
          "Follows the stated policy. If silent, discloses use and is ready to explain every line.",
      },
    ],
    scope,
    decisions: [...BASE_DECISIONS, ...topics.map((t) => TOPIC_DECISIONS[t])],
    traps: [],
    poolTraps: Object.keys(TRAPS),
  });
};
