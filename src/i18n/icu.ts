/**
 * @file src/i18n/icu.ts
 * @desc The ICU MessageFormat subset the site's messages use: `{arg}`, `plural` (with `#` and
 *       `=n` cases), `select`, and `<tag>…</tag>` for rich text. One parser serves the client
 *       formatter, the pseudo-locale and the message checker, so all three read messages alike.
 *       Apostrophes follow ICU: `''` is one apostrophe, and `'` before a `{`, `}`, `<` or `#`
 *       quotes up to the next `'`. A lone apostrophe, as in "don't", is literal.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

/** One piece of a parsed message. */
export type Part =
  | { type: "text"; value: string }
  | { type: "arg"; name: string }
  | { type: "pound" }
  | { type: "plural"; name: string; cases: Record<string, Part[]> }
  | { type: "select"; name: string; cases: Record<string, Part[]> }
  | { type: "tag"; name: string; children: Part[] };

/** Values a message may be given: plain values for arguments, functions for tags. */
export type Values = Record<
  string,
  string | number | boolean | Date | null | undefined | ((chunks: never) => unknown)
>;

/** A parse failure, with the message it came from. */
export class IcuError extends Error {}

/**
 * Parse a message into parts.
 * @param src - the message text
 * @returns the parts in order
 * @throws IcuError on an unclosed brace or tag, or an unknown argument type
 */
export const parse = (src: string): Part[] => {
  let i = 0;
  const fail = (why: string): never => {
    throw new IcuError(`${why} at ${i} in "${src}"`);
  };
  const name = (): string => {
    const m = /^\s*([\w.-]+)\s*/.exec(src.slice(i));
    if (!m) fail("expected a name");
    i += (m as RegExpExecArray)[0].length;
    return (m as RegExpExecArray)[1];
  };
  const expect = (ch: string) => {
    while (src[i] === " " || src[i] === "\n") i++;
    if (src[i] !== ch) fail(`expected "${ch}"`);
    i++;
  };

  /**
   * Read parts until a closing brace or a closing tag.
   * @param inPlural - whether `#` stands for the plural number here
   * @param closeTag - the tag name whose `</name>` ends this run, if any
   */
  const parts = (inPlural: boolean, closeTag?: string): Part[] => {
    const out: Part[] = [];
    let text = "";
    const flush = () => {
      if (text) out.push({ type: "text", value: text });
      text = "";
    };
    while (i < src.length) {
      const c = src[i];
      if (c === "'") {
        const next = src[i + 1];
        if (next === "'") {
          text += "'";
          i += 2;
        } else if (next === "{" || next === "}" || next === "<" || (inPlural && next === "#")) {
          const end = src.indexOf("'", i + 1);
          text += src.slice(i + 1, end < 0 ? src.length : end);
          i = end < 0 ? src.length : end + 1;
        } else {
          text += c;
          i++;
        }
      } else if (c === "{") {
        flush();
        i++;
        out.push(argument(inPlural));
      } else if (c === "}") {
        break;
      } else if (c === "#" && inPlural) {
        flush();
        out.push({ type: "pound" });
        i++;
      } else if (c === "<" && src[i + 1] === "/") {
        if (!closeTag) fail("unexpected closing tag");
        break;
      } else if (c === "<" && /^<[A-Za-z][\w-]*>/.test(src.slice(i))) {
        flush();
        const m = /^<([A-Za-z][\w-]*)>/.exec(src.slice(i)) as RegExpExecArray;
        i += m[0].length;
        const children = parts(inPlural, m[1]);
        const close = `</${m[1]}>`;
        if (!src.startsWith(close, i)) fail(`unclosed <${m[1]}>`);
        i += close.length;
        out.push({ type: "tag", name: m[1], children });
      } else {
        text += c;
        i++;
      }
    }
    flush();
    return out;
  };

  /**
   * Read what follows a `{`: a plain argument or a plural or select block.
   * @param inPlural - whether the enclosing run is a plural case
   */
  const argument = (inPlural: boolean): Part => {
    const arg = name();
    if (src[i] === "}") {
      i++;
      return { type: "arg", name: arg };
    }
    expect(",");
    const kind = name();
    if (kind !== "plural" && kind !== "select") fail(`unsupported type "${kind}"`);
    expect(",");
    const cases: Record<string, Part[]> = {};
    for (;;) {
      while (/\s/.test(src[i] ?? "")) i++;
      if (src[i] === "}") break;
      const m = /^(=?[\w-]+)\s*/.exec(src.slice(i));
      if (!m) fail("expected a case");
      i += (m as RegExpExecArray)[0].length;
      expect("{");
      cases[(m as RegExpExecArray)[1]] = parts(kind === "plural" || inPlural);
      expect("}");
    }
    i++;
    if (!cases.other) fail(`${kind} without "other"`);
    return { type: kind as "plural" | "select", name: arg, cases };
  };

  const out = parts(false);
  if (i < src.length) fail("unexpected closing brace");
  return out;
};

/** Parsed messages by text, since the same message renders many times. */
const cache = new Map<string, Part[]>();

/**
 * Parse with a cache.
 * @param src - the message text
 * @returns the parts
 */
export const parsed = (src: string): Part[] => {
  let p = cache.get(src);
  if (!p) {
    p = parse(src);
    cache.set(src, p);
  }
  return p;
};

/** Plural rules and number formats by locale, built once each. */
const plurals = new Map<string, Intl.PluralRules>();
const numbers = new Map<string, Intl.NumberFormat>();

/**
 * Format parts into pieces: strings, and whatever tag functions return.
 * @param parts - the parsed message
 * @param values - argument values and tag functions
 * @param locale - for plural rules and number formatting
 * @param n - the number `#` stands for inside a plural case
 * @returns the pieces, adjacent strings joined
 */
export const render = (parts: Part[], values: Values, locale: string, n?: number): unknown[] => {
  const out: unknown[] = [];
  const push = (v: unknown) => {
    if (typeof v === "string" && typeof out[out.length - 1] === "string") {
      out[out.length - 1] += v;
    } else out.push(v);
  };
  const num = (v: number): string => {
    let f = numbers.get(locale);
    if (!f) numbers.set(locale, (f = new Intl.NumberFormat(locale)));
    return f.format(v);
  };
  for (const p of parts) {
    if (p.type === "text") push(p.value);
    else if (p.type === "pound") push(n === undefined ? "#" : num(n));
    else if (p.type === "arg") {
      const v = values[p.name];
      push(typeof v === "number" ? num(v) : v instanceof Date ? v.toISOString() : String(v ?? ""));
    } else if (p.type === "select") {
      const key = String(values[p.name] ?? "other");
      for (const v of render(p.cases[key] ?? p.cases.other, values, locale, n)) push(v);
    } else if (p.type === "plural") {
      const count = Number(values[p.name] ?? 0);
      let rules = plurals.get(locale);
      if (!rules) plurals.set(locale, (rules = new Intl.PluralRules(locale)));
      const branch = p.cases[`=${count}`] ?? p.cases[rules.select(count)] ?? p.cases.other;
      for (const v of render(branch, values, locale, count)) push(v);
    } else {
      const children = render(p.children, values, locale, n);
      const fn = values[p.name];
      if (typeof fn === "function") push((fn as (c: unknown[]) => unknown)(children));
      else for (const v of children) push(v);
    }
  }
  return out;
};

/**
 * Format a message to plain text. Tag functions should return strings here.
 * @param src - the message text
 * @param values - argument values
 * @param locale - for plural rules and numbers
 * @returns the text
 */
export const format = (src: string, values: Values = {}, locale = "en"): string =>
  render(parsed(src), values, locale).map(String).join("");

/**
 * The argument and tag names a message uses, and the plural cases it defines, for comparing a
 * translation with its source.
 * @param parts - the parsed message
 * @returns sorted names: `arg`, `<tag>`, and `arg:case` for each plural or select case
 */
export const signature = (parts: Part[]): string[] => {
  const names = new Set<string>();
  const walk = (ps: Part[]) => {
    for (const p of ps) {
      if (p.type === "arg") names.add(p.name);
      else if (p.type === "tag") {
        names.add(`<${p.name}>`);
        walk(p.children);
      } else if (p.type === "plural" || p.type === "select") {
        names.add(p.name);
        if (p.type === "select") for (const k of Object.keys(p.cases)) names.add(`${p.name}:${k}`);
        for (const c of Object.values(p.cases)) walk(c);
      }
    }
  };
  walk(parts);
  return [...names].sort();
};
