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
const mark = (w: string) => /^.+[A-Z0-9]/.test(w) || /[a-z][.]/.test(w);
const shouted = (from: string, to: string) =>
  from.length > 4 && from === from.toUpperCase() && to !== to.toUpperCase();

// Canonical spelling of a skill-list entry ("javascript" -> "JavaScript"), or undefined when it is fine or unknown.
// Multi-word names count only when a word in them is distinctive: "github actions" yes, "reverse engineering" no.
export const canonicalSkill = (term: string): string | undefined => {
  const t = term.trim();
  const canon = BY_LOWER.get(t.toLowerCase());
  if (!canon || canon === t || EITHER.has(t.toLowerCase()) || shouted(t, canon)) return undefined;
  return !/\s/.test(canon) || canon.split(/\s+/).some(mark) ? canon : undefined;
};

// In sentences only distinctive names are safe to correct: an inner capital or digit (JavaScript, Next.js),
// or an acronym of three or more letters. "Go", "Rust" and "Spring" are words too, so they are left alone.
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
    .map(escape)
    .join("|")})(?![\\w#+/-]|\\.\\w)`,
  "gi",
);

export type CasingHit = { from: string; to: string };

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

export const fixCasing = (text: string): string => {
  const hits = new Map(casingHits(text).map((h) => [h.from, h.to]));
  return hits.size ? text.replace(PROSE_RE, (m) => hits.get(m) ?? m) : text;
};
