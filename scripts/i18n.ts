/**
 * @file scripts/i18n.ts
 * @desc Checks the message files and the code that uses them. Errors: an English message that
 *       does not parse; a translation that does not parse, has a key English lacks, or uses
 *       different arguments, tags or select cases than English; a brief text file with a key
 *       English lacks; a lexicon file whose lists differ in shape from lexicon/en.json.
 *       Warnings: a key a translation
 *       lacks (English shows instead), an English key no code seems to use, and visible text in
 *       JSX that does not come from a message. `--strict` turns the JSX text warnings into
 *       errors. Mark a deliberate literal with an `i18n-ignore` comment on its line or the line
 *       above.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import ts from "typescript";
import { parse, signature } from "../src/i18n/icu";

type Tree = { [k: string]: string | Tree };

const ROOT = join(import.meta.dirname, "..");
const MESSAGES = join(ROOT, "messages");
const SRC = join(ROOT, "src");
const strict = process.argv.includes("--strict");

const errors: string[] = [];
const warnings: string[] = [];

/**
 * Flatten a tree to dot keys.
 * @param t - the tree
 * @param p - the prefix so far
 * @returns key to message
 */
const flat = (t: Tree, p = ""): Map<string, string> => {
  const out = new Map<string, string>();
  for (const [k, v] of Object.entries(t)) {
    if (typeof v === "string") out.set(p + k, v);
    else for (const [kk, vv] of flat(v, `${p}${k}.`)) out.set(kk, vv);
  }
  return out;
};

/**
 * Read one locale's messages, every namespace.
 * @param locale - the folder name
 * @returns `namespace.key` to message
 */
const load = (locale: string): Map<string, string> => {
  const out = new Map<string, string>();
  for (const f of readdirSync(join(MESSAGES, locale)).filter((f) => f.endsWith(".json"))) {
    const tree = JSON.parse(readFileSync(join(MESSAGES, locale, f), "utf8")) as Tree;
    for (const [k, v] of flat(tree, `${f.slice(0, -5)}.`)) out.set(k, v);
  }
  return out;
};

/**
 * Parse a message and return its signature, or record the parse error.
 * @param where - locale and key, for the report
 * @param src - the message
 * @returns the signature, or undefined when it does not parse
 */
const sig = (where: string, src: string): string[] | undefined => {
  try {
    return signature(parse(src));
  } catch (e) {
    errors.push(`${where}: ${(e as Error).message}`);
    return undefined;
  }
};

/**
 * Every file under a folder with one of the extensions.
 * @param dir - the folder
 * @param ext - extensions to keep
 * @returns absolute paths
 */
const walk = (dir: string, ext: RegExp): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p, ext) : ext.test(f) ? [p] : [];
  });

// 1. English parses; translations match it.
const en = load("en");
const enSig = new Map<string, string[]>();
for (const [k, v] of en) {
  const s = sig(`en ${k}`, v);
  if (s) enSig.set(k, s);
}
for (const locale of readdirSync(MESSAGES).filter((d) => d !== "en")) {
  if (!statSync(join(MESSAGES, locale)).isDirectory()) continue;
  const tr = load(locale);
  for (const [k, v] of tr) {
    const base = enSig.get(k);
    if (!en.has(k)) {
      errors.push(`${locale} ${k}: not in English`);
      continue;
    }
    const s = sig(`${locale} ${k}`, v);
    if (s && base && s.join() !== base.join())
      errors.push(`${locale} ${k}: uses {${s.join(", ")}}, English uses {${base.join(", ")}}`);
  }
  const missing = [...en.keys()].filter((k) => !tr.has(k));
  if (missing.length) warnings.push(`${locale}: ${missing.length} keys untranslated`);
}

// 1b. Brief text (plain text, not ICU): a translation may only use keys English has.
const BRIEFS = (locale: string) => join(MESSAGES, locale, "briefs");
const flatAny = (t: unknown, p = ""): string[] =>
  typeof t === "string"
    ? [p]
    : Object.entries(t as Record<string, unknown>).flatMap(([k, v]) =>
        flatAny(v, p ? `${p}.${k}` : k),
      );
for (const locale of readdirSync(MESSAGES).filter((d) => d !== "en")) {
  const dir = BRIEFS(locale);
  if (!statSync(join(MESSAGES, locale)).isDirectory()) continue;
  let files: string[] = [];
  try {
    files = readdirSync(dir).filter((f) => f.endsWith(".json"));
  } catch {
    continue;
  }
  for (const f of files) {
    let base: Set<string>;
    try {
      base = new Set(flatAny(JSON.parse(readFileSync(join(BRIEFS("en"), f), "utf8"))));
    } catch {
      errors.push(`${locale} briefs/${f}: no English file`);
      continue;
    }
    const keys = flatAny(JSON.parse(readFileSync(join(dir, f), "utf8")));
    for (const k of keys)
      if (!base.has(k)) errors.push(`${locale} briefs/${f} ${k}: not in English`);
    if (keys.length < base.size)
      warnings.push(`${locale} briefs/${f}: ${base.size - keys.length} texts untranslated`);
  }
}

// 1c. Lexicons (lexicon/<code>.json): plain word lists. Each file must have English's shape:
//     the same keys, with a list of strings, 12 lists for months, or one string, at every leaf.
const LEX = join(ROOT, "lexicon");
const shape = (v: unknown, p: string, out: Map<string, string>) => {
  if (Array.isArray(v))
    out.set(
      p,
      v.every((x) => typeof x === "string")
        ? "words"
        : v.length === 12 && v.every(Array.isArray)
          ? "months"
          : "bad",
    );
  else if (v && typeof v === "object")
    for (const [k, x] of Object.entries(v)) shape(x, p ? `${p}.${k}` : k, out);
  else out.set(p, typeof v === "string" ? "text" : "bad");
};
const lexShape = (f: string) => {
  const out = new Map<string, string>();
  shape(JSON.parse(readFileSync(join(LEX, f), "utf8")), "", out);
  return out;
};
const enLex = lexShape("en.json");
for (const f of readdirSync(LEX).filter((f) => f.endsWith(".json") && f !== "en.json")) {
  const tr = lexShape(f);
  for (const [k, kind] of tr) {
    const base = enLex.get(k);
    // Headings may name only the sections a language uses.
    if (!base && !k.startsWith("read.headings.")) errors.push(`lexicon/${f} ${k}: not in English`);
    else if (kind === "bad" || (base && kind !== base))
      errors.push(
        `lexicon/${f} ${k}: not ${base === "text" ? "a string" : `a ${base ?? "words"} list`}`,
      );
  }
  for (const k of enLex.keys())
    if (!tr.has(k) && !k.startsWith("read.headings."))
      errors.push(`lexicon/${f} ${k}: missing; use [] for none`);
  const months = (
    JSON.parse(readFileSync(join(LEX, f), "utf8")) as { write?: { months?: unknown[] } }
  ).write?.months;
  if (months && months.length !== 0 && months.length !== 12)
    errors.push(`lexicon/${f} write.months: needs 12 names, or [] for English`);
}

// 2. Unused English keys. A key counts as used when a string literal in src names it, or a
//    template literal builds keys under one of its parents (`rules.${id}.title`).
const files = walk(SRC, /\.(ts|tsx)$/);
const literals = new Set<string>();
const prefixes = new Set<string>();
const suffixes = new Set<string>();
for (const f of files) {
  const text = readFileSync(f, "utf8");
  for (const m of text.matchAll(/["'`]([\w-]+(?:\.[\w-]+)*)["'`]/g)) literals.add(m[1]);
  for (const m of text.matchAll(/`([\w-]+(?:\.[\w-]+)*)\.\$\{/g)) prefixes.add(m[1]);
  for (const m of text.matchAll(/`([\w-]+(?:\.[\w-]+)*)\.\$\{[^}]+\}\.([\w-]+)`/g))
    prefixes.add(`${m[1]}.*.${m[2]}`);
  // `${id}.q`: any key ending in that segment after a dynamic one.
  for (const m of text.matchAll(/`\$\{[^}]+\}\.([\w-]+)`/g)) suffixes.add(m[1]);
  // A message file imported as JSON and read by property, as in SEO.og.line1.
  for (const m of text.matchAll(/\b[A-Z]{2,}\.([a-z][\w]*(?:\.[\w]+)+)/g)) literals.add(m[1]);
}
/**
 * Whether code appears to use a key.
 * @param key - `namespace.path.to.key`
 * @returns true when some literal or template covers it
 */
const used = (key: string): boolean => {
  const parts = key.split(".");
  for (let i = 0; i < parts.length; i++) {
    const tail = parts.slice(i).join(".");
    if (literals.has(tail) && (tail.includes(".") || i === parts.length - 1)) return true;
  }
  // A template prefix anywhere before the last segment, as in `groups.${g}` or `rules.${id}.why`.
  for (let j = 0; j < parts.length - 1; j++)
    for (let i = j; i < parts.length - 1; i++) {
      const run = parts.slice(j, i + 1).join(".");
      if (prefixes.has(run)) return true;
    }
  if (parts.length > 2 && suffixes.has(parts[parts.length - 1])) return true;
  for (let j = 0; j < parts.length - 2; j++)
    if (prefixes.has(`${parts.slice(j, parts.length - 2).join(".")}.*.${parts[parts.length - 1]}`))
      return true;
  return false;
};
const unused = [...en.keys()].filter((k) => !used(k));
for (const k of unused) warnings.push(`unused? en ${k}`);

// 3. Visible text in JSX that is not from a message.
const TEXT_PROPS = new Set(["label", "title", "placeholder", "aria-label", "alt"]);
const jsx: string[] = [];
for (const f of files.filter((f) => f.endsWith(".tsx"))) {
  const text = readFileSync(f, "utf8");
  const lines = text.split("\n");
  const src = ts.createSourceFile(f, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const ignored = (node: ts.Node): boolean => {
    const line = src.getLineAndCharacterOfPosition(node.getStart()).line;
    return /i18n-ignore/.test(lines[line] ?? "") || /i18n-ignore/.test(lines[line - 1] ?? "");
  };
  const report = (node: ts.Node, what: string) => {
    if (ignored(node)) return;
    const { line } = src.getLineAndCharacterOfPosition(node.getStart());
    jsx.push(`${relative(ROOT, f)}:${line + 1} ${what}`);
  };
  const visit = (node: ts.Node) => {
    if (ts.isJsxText(node) && /[A-Za-z]{2,}/.test(node.text)) {
      report(node, JSON.stringify(node.text.trim().slice(0, 60)));
    } else if (
      ts.isJsxAttribute(node) &&
      TEXT_PROPS.has(node.name.getText(src)) &&
      // A ScoreLine label is the rate() key; its shown name comes from `name`.
      !(
        node.name.getText(src) === "label" && /^<ScoreLine\b/.test(node.parent.parent.getText(src))
      ) &&
      node.initializer &&
      ts.isStringLiteral(node.initializer) &&
      /[A-Za-z]{2,}/.test(node.initializer.text)
    ) {
      report(
        node,
        `${node.name.getText(src)}=${JSON.stringify(node.initializer.text.slice(0, 60))}`,
      );
    }
    ts.forEachChild(node, visit);
  };
  visit(src);
}
(strict ? errors : warnings).push(...jsx.map((j) => `text not from a message: ${j}`));

const verbose = process.argv.includes("--verbose");
for (const w of verbose ? warnings : warnings.filter((w) => !w.startsWith("text not"))) {
  console.warn(`warn  ${w}`);
}
for (const e of errors) console.error(`error ${e}`);
console.log(
  `${en.size} English messages, ${unused.length} possibly unused, ${jsx.length} JSX literals, ${errors.length} errors`,
);
process.exit(errors.length ? 1 : 0);
