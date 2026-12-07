/**
 * @file src/lib/render/markdown.ts
 * @desc Exports a resume as Markdown or as plain text for application forms.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { dateWordsFor, resumeLanguage } from "../lang";
import type { Resume, SectionKey } from "../resume/types";
import { sectionOrder } from "../resume/validate";
import { showDate, showRange } from "./dates";
import { emphasisTerms, emphasizeMarkdown } from "./emphasis";

/**
 * Format one list entry as - **Title**, detail (date) · url: summary.
 * @param title - bold lead text
 * @param detail - text after the title
 * @param date - date shown in brackets, already formatted
 * @param url - link shown after a dot
 * @param summary - text after a colon
 * @returns the Markdown list line
 */
const item = (
  title?: string,
  detail?: string,
  date?: string,
  url?: string,
  summary?: string,
): string => {
  const head = [title ? `**${title}**` : "", detail].filter(Boolean).join(", ");
  return `- ${head}${date ? ` (${date})` : ""}${url ? ` · ${url}` : ""}${summary ? `: ${summary}` : ""}`;
};

/**
 * Render the resume as Markdown, with sections in the resume's own order and keywords bolded.
 * @param r - the resume
 * @returns the Markdown document
 */
export const toMarkdown = (r: Resume): string => {
  const b = r.basics;
  const terms = emphasisTerms(r);
  const em = (t: string) => emphasizeMarkdown(t, terms);
  const words = dateWordsFor(resumeLanguage(r));
  const out: string[] = [];
  if (b.name) out.push(`# ${b.name}`);
  if (b.label) out.push(`**${b.label}**`);
  const contact = [
    b.email,
    b.phone,
    b.url,
    ...(b.profiles ?? []).map((p) => p.url ?? p.username),
    b.location?.address ?? b.location?.city,
  ]
    .filter(Boolean)
    .join(" · ");
  if (contact) out.push(contact);
  if (b.summary) out.push("", em(b.summary));

  const sections: Record<SectionKey, () => void> = {
    work() {
      if (!r.work?.length) return;
      out.push("", "## Experience");
      for (const w of r.work) {
        const title = [w.position, w.name].filter(Boolean).join(", ");
        out.push(
          "",
          `### ${title}`,
          [showRange(w.startDate, w.endDate, words), w.url].filter(Boolean).join(" · "),
        );
        if (w.summary) out.push("", em(w.summary));
        if (w.highlights?.length) out.push("", ...w.highlights.map((h) => `- ${em(h)}`));
        if (w.engagements?.length) {
          if (w.engagementsTitle) out.push("", `**${w.engagementsTitle}**`);
          for (const e of w.engagements) {
            out.push(
              "",
              `#### ${[e.position, e.name].filter(Boolean).join(", ")}`,
              [showRange(e.startDate, e.endDate, words), e.url].filter(Boolean).join(" · "),
            );
            if (e.summary) out.push("", em(e.summary));
            if (e.highlights?.length) out.push("", ...e.highlights.map((h) => `- ${em(h)}`));
          }
        }
      }
    },
    projects() {
      if (!r.projects?.length) return;
      out.push("", "## Projects");
      for (const p of r.projects) {
        out.push(
          "",
          `### ${p.name ?? ""}`,
          [p.url, p.keywords?.join(", ")].filter(Boolean).join(" · "),
        );
        if (p.description) out.push("", em(p.description));
        if (p.highlights?.length) out.push("", ...p.highlights.map((h) => `- ${em(h)}`));
      }
    },
    skills() {
      if (!r.skills?.length) return;
      out.push("", "## Skills", "");
      for (const s of r.skills)
        out.push(
          `- ${s.name ? `**${s.name}${s.keywords?.length ? ":" : ""}** ` : ""}${(s.keywords ?? []).join(", ")}`.trimEnd(),
        );
    },
    education() {
      if (!r.education?.length) return;
      out.push("", "## Education", "");
      for (const e of r.education) {
        const degree = [e.studyType, e.area].filter(Boolean).join(", ");
        const dates = showRange(e.startDate, e.endDate, words);
        out.push(
          `- **${e.institution ?? ""}**${degree ? `, ${degree}` : ""}${e.score ? `, ${/[a-z%/:]/i.test(e.score) ? e.score : `GPA ${e.score}`}` : ""}${dates ? ` (${dates})` : ""}`,
        );
      }
    },
    volunteer() {
      if (!r.volunteer?.length) return;
      out.push("", "## Volunteering");
      for (const v of r.volunteer) {
        out.push(
          "",
          `### ${[v.position, v.organization].filter(Boolean).join(", ")}`,
          [showRange(v.startDate, v.endDate, words), v.url].filter(Boolean).join(" · "),
        );
        if (v.summary) out.push("", em(v.summary));
        if (v.highlights?.length) out.push("", ...v.highlights.map((h) => `- ${em(h)}`));
      }
    },
    awards() {
      if (!r.awards?.length) return;
      out.push("", "## Awards", "");
      for (const a of r.awards)
        out.push(item(a.title, a.awarder, showDate(a.date, words), undefined, a.summary));
    },
    certificates() {
      if (!r.certificates?.length) return;
      out.push("", "## Certifications", "");
      for (const c of r.certificates)
        out.push(item(c.name, c.issuer, showDate(c.date, words), c.url));
    },
    publications() {
      if (!r.publications?.length) return;
      out.push("", "## Publications", "");
      for (const p of r.publications)
        out.push(item(p.name, p.publisher, showDate(p.releaseDate, words), p.url, p.summary));
    },
    languages() {
      if (!r.languages?.length) return;
      out.push(
        "",
        "## Languages",
        "",
        r.languages
          .filter((l) => l.language)
          .map((l) => `${l.language}${l.fluency ? ` (${l.fluency})` : ""}`)
          .join(", "),
      );
    },
    interests() {
      if (!r.interests?.length) return;
      out.push(
        "",
        "## Interests",
        "",
        r.interests
          .filter((n) => n.name || n.keywords?.length)
          .map((n) =>
            [
              n.name,
              n.keywords?.length
                ? n.name
                  ? `(${n.keywords.join(", ")})`
                  : n.keywords.join(", ")
                : "",
            ]
              .filter(Boolean)
              .join(" "),
          )
          .join(", "),
      );
    },
  };
  for (const key of sectionOrder(r)) sections[key]();
  return `${out
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()}\n`;
};

/**
 * Render the resume for application forms that want it pasted into a text box: the Markdown export without its markup. Section headings go to capitals so they still stand out.
 * @param r - the resume
 * @returns plain text
 */
export const toPlainText = (r: Resume): string => {
  return toMarkdown(r)
    .split("\n")
    .map((line) => {
      const h = line.match(/^(#{1,4}) (.*)$/);
      const text = (h ? h[2] : line).replace(/\*\*(.+?)\*\*/g, "$1");
      return h?.[1] === "##" ? text.toUpperCase() : text;
    })
    .join("\n");
};
