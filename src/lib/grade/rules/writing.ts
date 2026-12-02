import { findSkill } from "../skills";
import { W } from "../weights";
import { finding, rule } from "./types";

const SRC = "Research: Static Text Heuristics";
const BE = "(?:is|are|was|were|be|been|being)";
const PASSIVE = new RegExp(`\\b${BE}\\s+(?:\\w+ly\\s+)?(\\w+(?:ed|en))\\b`, "i");
// Participles that read as adjectives after "is/was".
const ADJECTIVE_PARTICIPLES = new Set(["interested", "experienced", "skilled", "based", "focused", "involved", "used", "excited", "dedicated", "motivated", "open", "often", "given", "even", "seen"]);
const FIRST_PERSON = /\b(?:I|me|my|myself)\b/g;
// "lead" and "work" are left out: "Lead engineer on..." is a noun phrase.
const PRESENT_START = /^(?:build|design|develop|manage|own|run|write|maintain|create|ship|drive|help|mentor)s?\b/i;
const PAST_START = /^\w+ed\b|^(?:built|led|wrote|ran|drove|grew|cut|made|took|set|won|sold|began|became|brought|taught|thought|found|kept|held|shipped)\b/i;
const BRITISH = /\b(?:colour|organis(?:e|ed|ation)|optimis(?:e|ed|ation)|analys(?:e|ed)|behaviour|centre|licence|favour|catalogue|realis(?:e|ed))\b/i;
const AMERICAN = /\b(?:color|organiz(?:e|ed|ation)|optimiz(?:e|ed|ation)|analyz(?:e|ed)|behavior|center|favor|catalog|realiz(?:e|ed))\b/i;

function syllables(word: string): number {
  const w = word.toLowerCase().replace(/[^a-z]/g, "");
  if (w.length <= 3) return 1;
  return Math.max(1, (w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "").replace(/^y/, "").match(/[aeiouy]{1,2}/g) ?? []).length);
}

// Industry words missing from general dictionaries.
const TECH_WORDS = new Set(
  ("frontend backend fullstack devops cybersecurity agentic bytecode monorepo onboarding middleware serverless " +
    "microservice microservices webhook webhooks codebase runtime runtimes dataset datasets signup login logout " +
    "toolchain tooling repo repos config configs async namespace namespaces pentest pentesting multithreaded " +
    "realtime opensource inbox upvote dropdown autocomplete deduplication dedupe linter linting transpiler " +
    "transpile minified hotfix hotfixes subdomain subdomains changelog stakeholder stakeholders roadmap analytics " +
    "observability scalability uptime downtime failover rollout rollouts walkthrough workflow workflows dashboard " +
    "dashboards ecommerce scalable natively lossy lossless intrinsics classloader classloaders lifecycle frameworks blockchain chatbot chatbots livestream timestamp timestamps")
    .split(" "),
);

// Lowercase words only: capitalised tokens are mostly names, products and acronyms.
function spellable(word: string): boolean {
  return word.length >= 4 && /^[a-z']+$/.test(word) && !TECH_WORDS.has(word) && !findSkill(word);
}

export const writingRules = [
  rule({ id: "first-person", score: "professionalism", title: "No I/me/my", why: "Resume bullets start with the verb; pronouns waste the first word.", source: SRC }, (c) => {
    const pronouns = c.bullets.join(" ").match(FIRST_PERSON) ?? [];
    return pronouns.length >= 2 ? [finding("first-person", W["first-person"], "Bullets use I/me/my. Start with the verb instead.", `${pronouns.length} uses`)] : [];
  }),
  rule({ id: "passive", score: "professionalism", title: "Active voice", why: "Passive bullets hide who did the work.", source: SRC }, (c) => {
    const hits = c.bullets.filter((b) => {
      const m = b.match(PASSIVE);
      return m && !ADJECTIVE_PARTICIPLES.has(m[1].toLowerCase());
    });
    return hits.length ? [finding("passive", Math.max(hits.length * W.passive, W["passive-cap"]), "Passive voice. Say what you did.", hits[0])] : [];
  }),
  rule({ id: "tense", score: "professionalism", title: "Consistent tense", why: "Past tense for finished roles, present for the current one.", source: SRC }, (c) => {
    const wrong = c.highlights.filter((h) => !h.current && PRESENT_START.test(h.text) && !PAST_START.test(h.text));
    return wrong.length ? [finding("tense-mixed", W["tense-mixed"], "Present tense in a role that has ended.", wrong[0].text)] : [];
  }),
  rule({ id: "bullet-length", score: "hirability", title: "Bullet length", why: "Under 6 words says nothing; over 40 words gets skipped.", source: SRC }, (c) => {
    const bad = c.highlights.filter((h) => {
      const n = h.text.split(/\s+/).length;
      return n < 6 || n > 40;
    });
    return bad.length ? [finding("bullet-length", Math.max(bad.length * W["bullet-length"], W["bullet-length-cap"]), "Bullets that are too short or too long.", bad[0].text)] : [];
  }),
  rule({ id: "repeated-verb", score: "personality", title: "Varied verbs", why: "Starting every bullet with the same verb reads as a template.", source: SRC }, (c) => {
    const counts = new Map<string, number>();
    for (const h of c.highlights) {
      const v = h.text.split(/\s+/)[0]?.toLowerCase().replace(/[^a-z-]/g, "");
      if (v) counts.set(v, (counts.get(v) ?? 0) + 1);
    }
    const min = Math.max(3, Math.ceil(c.highlights.length * 0.25));
    const top = [...counts.entries()].filter(([, n]) => n >= min).sort((a, b) => b[1] - a[1])[0];
    return top ? [finding("repeated-verb", W["repeated-verb"], `"${top[0]}" starts ${top[1]} bullets.`)] : [];
  }),
  rule({ id: "spelling", score: "professionalism", title: "Spelling", why: "Typos are the fastest way to lose a careful reader.", source: SRC }, (c) => {
    if (!c.spell) return [];
    // Drop URLs, emails and versioned tokens, then check each part of hyphenated words.
    const text = c.corpus.replace(/\S+[@/.]\S+/g, " ");
    const words = (text.match(/[A-Za-z][A-Za-z'-]*/g) ?? []).flatMap((t) => t.split("-")).map((w) => w.replace(/^'+|'+$|'s$/g, ""));
    // "highimpact": a hyphen lost in PDF extraction, not a typo, if it splits into two real words.
    const joined = (w: string) => {
      for (let i = 3; i <= w.length - 3; i++) if (c.spell!(w.slice(0, i)) && c.spell!(w.slice(i))) return true;
      return false;
    };
    const typos = [...new Set(words)].filter((w) => spellable(w) && !c.spell!(w) && !joined(w));
    if (!typos.length) return [];
    return [finding("typo", Math.max(typos.length * W.typo, W["typo-cap"]), `${typos.length} possible typos.`, typos.slice(0, 12).join(", "))];
  }),
  rule({ id: "spelling-variant", score: "professionalism", title: "One spelling variant", why: "Mixing US and UK spelling looks unedited.", source: SRC }, (c) => {
    const gb = c.corpus.match(BRITISH);
    const us = c.corpus.match(AMERICAN);
    if (gb && us) return [finding("spelling-variant", W["spelling-variant"], "Mixes US and UK spelling.", `${us[0]} / ${gb[0]}`)];
    const wrong = c.region.spelling === "us" ? gb : us;
    return wrong ? [finding("spelling-variant", 0, `${c.region.label} usually expects ${c.region.spelling === "us" ? "US" : "UK"} spelling.`, wrong[0])] : [];
  }),
  rule({ id: "reading-level", score: "professionalism", title: "Reading level (info)", why: "Flesch-Kincaid is built for prose, not bullets, so this is shown for interest only.", source: SRC }, (c) => {
    const text = c.bullets.join(". ");
    const words = text.match(/[A-Za-z]+/g) ?? [];
    const sentences = Math.max(1, c.bullets.length);
    if (words.length < 50) return [];
    const grade = 0.39 * (words.length / sentences) + 11.8 * (words.reduce((n, w) => n + syllables(w), 0) / words.length) - 15.59;
    return [finding("reading-level", 0, `Reading level about grade ${Math.round(grade)}.`)];
  }),
];
