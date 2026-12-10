/**
 * @file src/lib/grade/spelling.ts
 * @desc Typo detection shared by the resume and cover letter checks, with allowances for tech

 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { findSkill } from "./skills";
import type { SpellCheck } from "./types";

// Industry words missing from general dictionaries.
const TECH_WORDS = new Set(
  (
    "frontend backend fullstack devops cybersecurity agentic bytecode monorepo onboarding middleware serverless " +
    "microservice microservices webhook webhooks codebase runtime runtimes dataset datasets signup login logout " +
    "toolchain tooling repo repos config configs async namespace namespaces pentest pentesting multithreaded " +
    "realtime opensource inbox upvote dropdown autocomplete deduplication dedupe linter linting transpiler " +
    "transpile minified hotfix hotfixes subdomain subdomains changelog stakeholder stakeholders roadmap analytics " +
    "observability scalability uptime downtime failover rollout rollouts walkthrough workflow workflows dashboard " +
    "dashboards ecommerce scalable natively lossy lossless intrinsics classloader classloaders lifecycle frameworks blockchain chatbot chatbots livestream timestamp timestamps " +
    "architect architected architecting architecture architectures rebrand rebranded rebranding steganographic steganography cryptographic obfuscation obfuscator deobfuscation decompiler disassembler fuzzing fuzzer exploitability"
  ).split(" "),
);

/**
 * Tell whether a word should be spell-checked. Lowercase words only: capitalised tokens are
 * mostly names, products and acronyms. Tech words and skill names are skipped.
 * @param word - word to test
 * @returns true when it is safe to check
 */
const spellable = (word: string): boolean => {
  return word.length >= 4 && /^[a-z']+$/.test(word) && !TECH_WORDS.has(word) && !findSkill(word);
};

// The other English spelling is not a typo ("specialising" in a US check, "math" in a UK one).
// The spelling-variant rule deals with mixing them.
const VARIANTS: [RegExp, string][] = [
  [/is(e|es|ed|ing|ation|ations)$/, "iz$1"],
  [/iz(e|es|ed|ing|ation|ations)$/, "is$1"],
  [/ys(e|es|ed|ing)$/, "yz$1"],
  [/yz(e|es|ed|ing)$/, "ys$1"],
  [/our(s|ed|ing|ite|ites|able)?$/, "or$1"],
  [/or(s|ed|ing|ite|ites|able)?$/, "our$1"],
  [/tre(s)?$/, "ter$1"],
  [/ter(s)?$/, "tre$1"],
  [/ogue(s)?$/, "og$1"],
  [/og(s)?$/, "ogue$1"],
  [/ll(ed|ing|er|ers)$/, "l$1"],
  [/([^l])l(ed|ing|er|ers)$/, "$1ll$2"],
  [/ence$/, "ense"],
  [/ense$/, "ence"],
  [/^maths$/, "math"],
  [/^math$/, "maths"],
];
/**
 * Tell whether a word is correct in the other English spelling ("specialising" in a US check,
 * "math" in a UK one). The spelling-variant rule deals with mixing them.
 * @param w - word flagged as a typo
 * @param ok - spell check function
 * @returns true when a variant spelling passes the check
 */
const otherVariant = (w: string, ok: (w: string) => boolean) =>
  VARIANTS.some(([re, to]) => re.test(w) && ok(w.replace(re, to)));

/**
 * Find possible typos in any text: the one check the resume and the cover letter share. Drops
 * URLs, emails and versioned tokens, then checks each part of hyphenated words.
 * @param raw - text to check
 * @param spell - spell check function
 * @returns the distinct words that look misspelled
 */
export const typos = (raw: string, spell: SpellCheck): string[] => {
  const text = raw.replace(/\S+[@/.]\S+/g, " ");
  const words = (text.match(/[A-Za-z][A-Za-z'-]*/g) ?? [])
    .flatMap((t) => t.split("-"))
    .map((w) => w.replace(/^'+|'+$|'s$/g, ""));
  // "highimpact": a hyphen lost in PDF extraction, not a typo, if it splits into two real words.
  const joined = (w: string) => {
    for (let i = 3; i <= w.length - 3; i++)
      if (spell(w.slice(0, i)) && spell(w.slice(i))) return true;
    return false;
  };
  return [...new Set(words)].filter(
    (w) => spellable(w) && !spell(w) && !joined(w) && !otherVariant(w, spell),
  );
};
