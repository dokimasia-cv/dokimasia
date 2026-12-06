/**
 * @file src/lib/grade/casing.ts
 * @desc Finds and fixes miscased skill and tool names, such as javascript for JavaScript, in

 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { escapeRegExp } from "@/lib/utils/regex";
import { AMBIGUOUS, SKILLS } from "./skills";

// Names people miscase that are not in the skill dictionary.
const EXTRA = [
  "GitHub",
  "GitLab",
  "Bitbucket",
  "LinkedIn",
  "macOS",
  "LaTeX",
  "MATLAB",
  "OpenCV",
  "DevOps",
  "NoSQL",
  "JSON",
  "YAML",
  "XML",
  "JWT",
  "OpenAI",
  "ChatGPT",
  "PowerShell",
  "JavaFX",
  "TypeORM",
  "ASP.NET",
  "IntelliJ IDEA",
  "Objective-C",
  "HTML5",
  "CSS3",
  "CI/CD",
  "API",
  "APIs",
  "SDK",
  "UI/UX",
];
// Acronyms that are also plain words, or are written lowercase on purpose.
const NOT_IN_PROSE = new Set(["rest", "sap", "cobol", "api", "apis", "sdk", "nlp", "llms"]);

const NAMES = [...SKILLS.filter((s) => s.kind === "hard").map((s) => s.name), ...EXTRA];
const BY_LOWER = new Map(NAMES.map((n) => [n.toLowerCase(), n]));

// Canonical spelling of a skill-list entry ("javascript" -> "JavaScript"), or undefined when it is not a known name.
// "pandas" and "npm" are lowercase by their own projects' choice; do not correct either spelling.
const EITHER = new Set(["pandas", "npm", "dbt", "nginx", "jupyter"]);
/**
 * Tell whether a name has an inner capital, digit or dot, which marks it as a distinctive
 * spelling.
 * @param w - name to test
 * @returns true when the name is distinctive
 */
const mark = (w: string) => /^.+[A-Z0-9]/.test(w) || /[a-z][.]/.test(w);
/**
 * Tell whether a word is an all-caps rewrite of a mixed-case name, which is a style choice and
 * not a typo.
 * @param from - text as written
 * @param to - canonical spelling
 * @returns true when the original is a longer all-caps word and the canonical name is not
 */
const shouted = (from: string, to: string) =>
  from.length > 4 && from === from.toUpperCase() && to !== to.toUpperCase();

/**
 * Look up the canonical spelling of a skill-list entry ("javascript" to "JavaScript"). Multi-
 * word names count only when a word in them is distinctive: "github actions" yes, "reverse
 * engineering" no. "pandas" and "npm" are lowercase by their own projects' choice, so neither
 * spelling is corrected.
 * @param term - skill as the user wrote it
 * @returns the canonical spelling, or undefined when it is already right or unknown
 */
export const canonicalSkill = (term: string): string | undefined => {
  const t = term.trim();
  const canon = BY_LOWER.get(t.toLowerCase());
  if (!canon || canon === t || EITHER.has(t.toLowerCase()) || shouted(t, canon)) return undefined;
  return !/\s/.test(canon) || canon.split(/\s+/).some(mark) ? canon : undefined;
};

/**
 * Tell whether a name is safe to correct inside sentences. Only an inner capital or digit
 * (JavaScript, Next.js) or an acronym of three or more letters qualifies; "Go", "Rust" and
 * "Spring" are words too, so they are left alone.
 * @param n - skill or tool name
 * @returns true when the name can be corrected in prose
 */
const distinctive = (n: string) =>
  !/\s/.test(n) &&
  n.length >= 3 &&
  !AMBIGUOUS.has(n.toLowerCase()) &&
  !NOT_IN_PROSE.has(n.toLowerCase()) &&
  mark(n);
const PROSE = new Map(NAMES.filter(distinctive).map((n) => [n.toLowerCase(), n]));
const PROSE_RE = new RegExp(
  `(?<![\\w.#+/@-])(?:${[...PROSE.keys()]
    .sort((a, b) => b.length - a.length)
    .map(escapeRegExp)
    .join("|")})(?![\\w#+/-]|\\.\\w)`,
  "gi",
);

export type CasingHit = { from: string; to: string };

/**
 * Find miscased skill and tool names in running text.
 * @param text - prose to scan
 * @returns each wrong spelling with its canonical form
 */
export const casingHits = (text: string): CasingHit[] => {
  const out: CasingHit[] = [];
  for (const m of text.matchAll(PROSE_RE)) {
    const to = PROSE.get(m[0].toLowerCase());
    if (!to) continue;
    // "JAVASCRIPT" in an all-caps heading is a style choice, not a typo.
    if (m[0] !== to && !shouted(m[0], to)) out.push({ from: m[0], to });
  }
  return out;
};

/**
 * Rewrite every miscased name found by casingHits to its canonical spelling.
 * @param text - prose to fix
 * @returns the corrected text, or the same string when nothing needed fixing
 */
export const fixCasing = (text: string): string => {
  const hits = new Map(casingHits(text).map((h) => [h.from, h.to]));
  return hits.size ? text.replace(PROSE_RE, (m) => hits.get(m) ?? m) : text;
};
