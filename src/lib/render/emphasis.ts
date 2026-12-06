import { escapeRegExp } from "@/lib/utils/regex";
import type { Resume } from "../resume/types";

export type Segment = { text: string; bold: boolean };

// Keywords bolded wherever they appear in prose. Stored as an extension
// (`meta.dokimasia.emphasis`) so the strings stay plain JSON Resume.
export const emphasisTerms = (resume: Resume): string[] => {
  return resume.meta?.dokimasia?.emphasis ?? [];
};

export const emphasize = (text: string, terms: string[]): Segment[] => {
  const words = terms
    .map((t) => t.trim())
    .filter(Boolean)
    .sort((a, b) => b.length - a.length);
  // Legacy inline **x** markers still render bold.
  const parts = [...words.map((w) => `(?<![\\w])${escapeRegExp(w)}(?![\\w])`), "\\*\\*.+?\\*\\*"];
  const re = new RegExp(parts.join("|"), "g");
  const out: Segment[] = [];
  let last = 0;
  for (const m of text.matchAll(re)) {
    if (m.index > last) out.push({ text: text.slice(last, m.index), bold: false });
    out.push({ text: m[0].replace(/^\*\*|\*\*$/g, ""), bold: true });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last), bold: false });
  return out;
};

export const emphasizeMarkdown = (text: string, terms: string[]): string => {
  return emphasize(text, terms)
    .map((s) => (s.bold ? `**${s.text}**` : s.text))
    .join("");
};

// Pulls inline **x** markers out of every string into the keyword list.
export const liftEmphasis = (resume: Resume): Resume => {
  const found = new Set<string>(emphasisTerms(resume));
  const strip = (v: unknown): unknown => {
    if (typeof v === "string")
      return v.replace(
        /\*\*(.+?)\*\*/g,
        (_, t: string) => (
          found.add(
            t
              .trim()
              .replace(/^[([]+|[)\]]+$/g, "")
              .replace(/\s*[([][^)\]]*$/, ""),
          ),
          t
        ),
      );
    if (Array.isArray(v)) return v.map(strip);
    if (v && typeof v === "object")
      return Object.fromEntries(
        Object.entries(v).map(([k, x]) => [k, k === "meta" ? x : strip(x)]),
      );
    return v;
  };
  const out = strip(resume) as Resume;
  if (!found.size) return out;
  return {
    ...out,
    meta: { ...out.meta, dokimasia: { ...out.meta?.dokimasia, emphasis: [...found] } },
  };
};
