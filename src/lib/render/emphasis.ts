/**
 * @file src/lib/render/emphasis.ts
 * @desc Keyword emphasis for resume prose: finds the terms to bold, splits text into bold
 *       and plain segments, and lifts inline ** markers into the keyword list.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { escapeRegExp } from "@/lib/utils/regex";
import type { Resume } from "../resume/types";

export type Segment = { text: string; bold: boolean };

/**
 * Read the keywords bolded wherever they appear in prose. They are stored as an extension (meta.dokimasia.emphasis) so the strings stay plain JSON Resume.
 * @param resume - the resume
 * @returns the keywords, empty when none are set
 */
export const emphasisTerms = (resume: Resume): string[] => {
  return resume.meta?.dokimasia?.emphasis ?? [];
};

/**
 * Split text into bold and plain segments around the keywords. Longer terms win, and legacy inline ** markers still render bold.
 * @param text - the prose
 * @param terms - keywords to bold
 * @returns ordered segments
 */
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

/**
 * Render text with its keywords wrapped in Markdown bold.
 * @param text - the prose
 * @param terms - keywords to bold
 * @returns the Markdown text
 */
export const emphasizeMarkdown = (text: string, terms: string[]): string => {
  return emphasize(text, terms)
    .map((s) => (s.bold ? `**${s.text}**` : s.text))
    .join("");
};

/**
 * Pull inline ** markers out of every string into the keyword list, leaving plain text. The meta block is not touched.
 * @param resume - the resume to clean
 * @returns the resume with markers removed and keywords recorded
 */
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
