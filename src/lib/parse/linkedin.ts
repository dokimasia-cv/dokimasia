/**
 * @file src/lib/parse/linkedin.ts
 * @desc Reader for LinkedIn's Save to PDF export. It has one fixed layout with a sidebar
 *       and a main column, which the general parser would mix together.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { PdfDoc, PdfItem } from "../pdf/types";
import type { Education, Resume, Work } from "../resume/types";
import { parseDateRange } from "./dates";

// LinkedIn's "Save to PDF" export has one fixed layout: a sidebar (contact, top skills,
// languages, certifications, honors) left of a main column (name, headline, location,
// then Summary, Experience and Education). The general parser reads it as one column
// and mixes the two, so it gets its own reader.

type Row = { text: string; size: number; x: number; y: number; page: number };

const SIDEBAR_MAX_X = 200;
const FOOTER = /^Page \d+ of \d+$/;
const DURATION = /^\(?\s*(?:less than a year|\d+ years?(?: \d+ months?)?|\d+ months?)\s*\)?$/i;
const CONTACT_LABEL =
  /\((LinkedIn|Personal|Company|Portfolio|Blog|RSS Feed|Other|Mobile|Home|Work)\)$/;
const EMAIL = /^[\w.+-]+@[\w-]+(?:\.[\w-]+)+$/;
const BULLET = /^\s*[•●▪◦‣∙*–-]\s+/;
const MAIN_HEADINGS = [
  "Summary",
  "Experience",
  "Education",
  "Volunteer Experience",
  "Licenses & Certifications",
];
/**
 * Compare two font sizes with a small tolerance. Company names (12pt) and role titles (11.5pt) differ by half a point.
 * @param a - first size
 * @param b - second size
 * @returns true when they are the same size
 */
const near = (a: number, b: number) => Math.abs(a - b) < 0.2;

const ENTITY: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  "#39": "'",
};
/**
 * Decode the few HTML entities LinkedIn writes into text, such as CS &amp; Math.
 * @param s - text with entities
 * @returns plain text
 */
const decode = (s: string) =>
  s.replace(/&(amp|lt|gt|quot|apos|#39);/g, (_, e: string) => ENTITY[e]);

/**
 * Turn items that share a baseline into rows, left to right. The sidebar and main column are read apart first.
 * @param items - PDF text items
 * @returns sidebar rows followed by main-column rows
 */
const rows = (items: PdfItem[]): Row[] => {
  return [
    ...rowsOf(items.filter((i) => i.x < SIDEBAR_MAX_X)),
    ...rowsOf(items.filter((i) => i.x >= SIDEBAR_MAX_X)),
  ];
};

/**
 * Group sorted items into rows by baseline and drop page footers.
 * @param items - items from one column
 * @returns the rows
 */
const rowsOf = (items: PdfItem[]): Row[] => {
  const sorted = [...items].sort((a, b) => a.page - b.page || a.y - b.y || a.x - b.x);
  const out: Row[] = [];
  for (const i of sorted) {
    const last = out.at(-1);
    if (last && last.page === i.page && Math.abs(last.y - i.y) < 2) {
      last.text = decode(`${last.text} ${i.str}`.replace(/\s+/g, " ").trim());
      last.size = Math.max(last.size, i.size);
    } else if (i.str.trim())
      out.push({ text: decode(i.str.trim()), size: i.size, x: i.x, y: i.y, page: i.page });
  }
  return out.filter((r) => !FOOTER.test(r.text));
};

/**
 * Detect a LinkedIn PDF export from its page footer, sidebar labels and main headings.
 * @param doc - the extracted PDF
 * @returns true when it looks like a LinkedIn export
 */
export const isLinkedIn = (doc: PdfDoc): boolean => {
  const all = rows(doc.items);
  const side = all.filter((r) => r.page === 1 && r.x < SIDEBAR_MAX_X).map((r) => r.text);
  const main = all.filter((r) => r.x >= SIDEBAR_MAX_X).map((r) => r.text);
  const footer = doc.items
    .filter((i) => i.page === 1)
    .map((i) => i.str)
    .join(" ");
  return (
    /Page 1 of \d+/.test(footer) &&
    (side.includes("Contact") || side.includes("Top Skills")) &&
    main.some((t) => t === "Experience" || t === "Summary" || t === "Education")
  );
};

/**
 * Split rows into the lines before the first heading and each heading's body.
 * @param list - rows in order
 * @param isHeading - says whether a row is a heading
 * @returns the head rows and the named sections
 */
const sectionsOf = (list: Row[], isHeading: (r: Row) => boolean) => {
  const head: Row[] = [];
  const sections: { name: string; rows: Row[] }[] = [];
  for (const r of list) {
    if (isHeading(r)) sections.push({ name: r.text, rows: [] });
    else (sections.at(-1)?.rows ?? head).push(r);
  }
  return { head, sections };
};

/**
 * Rejoin wrapped lines. A bigger gap than a line wrap, or a bullet, starts a new paragraph.
 * @param list - rows in order
 * @returns the paragraphs
 */
const paragraphs = (list: Row[]): string[] => {
  const out: string[] = [];
  let prev: Row | undefined;
  for (const r of list) {
    const gap = prev && prev.page === r.page ? r.y - prev.y : 0;
    if (!prev || BULLET.test(r.text) || gap > r.size * 2.2) out.push(r.text.replace(BULLET, ""));
    else out[out.length - 1] = `${out[out.length - 1]} ${r.text}`;
    prev = r;
  }
  return out.map((p) => p.trim()).filter(Boolean);
};

/**
 * Read the Experience section: company names, role titles, dates, location and description.
 * @param list - rows of the section
 * @returns work entries
 */
const readExperience = (list: Row[]): Work[] => {
  // Company names are the largest text in the section, role titles a step smaller.
  const sizes = [...new Set(list.map((r) => r.size))].sort((a, b) => b - a);
  const companySize = sizes[0];
  const titleSize = sizes.find((s) => s < companySize && s > (sizes.at(-1) ?? 0));
  const out: Work[] = [];
  let company = "";
  let role: { work: Work; dated: boolean; body: Row[]; last?: Row } | undefined;
  const close = () => {
    if (!role) return;
    const paras = paragraphs(role.body);
    if (paras.length > 1 && paras.slice(1).every((p) => p.length < 300)) {
      role.work.summary = paras[0];
      role.work.highlights = paras.slice(1);
    } else if (paras.length) role.work.summary = paras.join("\n\n");
    out.push(role.work);
    role = undefined;
  };
  for (const r of list) {
    if (near(r.size, companySize)) {
      close();
      company = r.text;
    } else if (titleSize && near(r.size, titleSize)) {
      close();
      role = { work: { name: company, position: r.text }, dated: false, body: [] };
    } else if (!role) {
    } else if (!role.dated) {
      const range = parseDateRange(r.text.replace(/\(.*\)$/, ""));
      if (range) {
        role.dated = true;
        if (range.start) role.work.startDate = range.start;
        if (range.end) role.work.endDate = range.end;
        role.last = r;
      } else if (!DURATION.test(r.text)) role.body.push(r);
    } else if (
      role.last &&
      !role.body.length &&
      r.page === role.last.page &&
      r.y - role.last.y < r.size * 1.7 &&
      !/[.!?]$/.test(r.text)
    ) {
      // A short line right under the dates is the role's location.
      role.work.location = r.text;
      role.last = r;
    } else role.body.push(r);
  }
  close();
  return out;
};

/**
 * Read the Education section: school, degree, field and dates.
 * @param list - rows of the section
 * @returns education entries
 */
const readEducation = (list: Row[]): Education[] => {
  const top = Math.max(...list.map((r) => r.size));
  const out: Education[] = [];
  for (const r of list) {
    if (near(r.size, top)) {
      out.push({ institution: r.text });
      continue;
    }
    const e = out.at(-1);
    if (!e || e.studyType) continue;
    // "Associate of Science - AS, Mathematics · (2024 - 2027)"
    const [degree, when] = r.text.split(/\s+·\s+/);
    const range = when ? parseDateRange(when.replace(/[()]/g, "")) : null;
    if (range?.start) e.startDate = range.start;
    if (range?.end) e.endDate = range.end;
    const [type, ...area] = degree.split(/,\s*/);
    if (type) e.studyType = type.trim();
    if (area.length) e.area = area.join(", ").trim();
  }
  return out;
};

/**
 * Read the sidebar Contact box into email, phone, website and profiles. Long URLs wrap, so a label closes the value.
 * @param list - rows of the box
 * @param resume - the resume to fill in
 */
const readContact = (list: Row[], resume: Resume) => {
  const basics = resume.basics;
  let pending = "";
  for (const r of list) {
    const text = pending + r.text;
    if (EMAIL.test(r.text)) {
      basics.email = r.text;
      continue;
    }
    const label = text.match(CONTACT_LABEL);
    if (!label) {
      // Long URLs wrap; the label closes them.
      pending = text;
      continue;
    }
    pending = "";
    const value = text.replace(CONTACT_LABEL, "").replace(/\s+/g, "").trim();
    const kind = label[1];
    if (["Mobile", "Home", "Work"].includes(kind))
      basics.phone = text.replace(CONTACT_LABEL, "").trim();
    else if (kind === "LinkedIn") {
      const url = `https://${value.replace(/^https?:\/\//, "")}`;
      const username = url.match(/linkedin\.com\/in\/([^/?#]+)/i)?.[1];
      (basics.profiles ??= []).push({
        network: "LinkedIn",
        url,
        ...(username ? { username } : {}),
      });
    } else if (value) {
      const url = /^https?:\/\//.test(value) ? value : `https://${value}`;
      if (!basics.url) basics.url = url;
      else (basics.profiles ??= []).push({ network: kind, url });
    }
  }
};

/**
 * Read a LinkedIn PDF export into a Resume: name, headline, summary, experience, education and the sidebar boxes.
 * @param doc - the extracted PDF
 * @returns the parsed resume
 */
export const readLinkedIn = (doc: PdfDoc): Resume => {
  const all = rows(doc.items);
  const side = all.filter((r) => r.x < SIDEBAR_MAX_X);
  const main = all.filter((r) => r.x >= SIDEBAR_MAX_X);
  const resume: Resume = { basics: {} };

  const headingSize = Math.max(
    ...main.filter((r) => MAIN_HEADINGS.includes(r.text)).map((r) => r.size),
    0,
  );
  const { head, sections } = sectionsOf(
    main,
    (r) => MAIN_HEADINGS.includes(r.text) && near(r.size, headingSize),
  );
  const nameRow = head.reduce<Row | undefined>(
    (a, b) => (!a || b.size > a.size ? b : a),
    undefined,
  );
  if (nameRow) {
    resume.basics.name = nameRow.text;
    const rest = head.filter((r) => r !== nameRow && r.y > nameRow.y);
    // Headline lines, then one location line.
    const last = rest.at(-1);
    if (rest.length > 1 && last) resume.basics.location = { address: last.text };
    const headline = (rest.length > 1 ? rest.slice(0, -1) : rest).map((r) => r.text).join(" ");
    if (headline) resume.basics.label = headline;
  }

  for (const s of sections) {
    if (s.name === "Summary") resume.basics.summary = paragraphs(s.rows).join("\n\n");
    else if (s.name === "Experience") resume.work = readExperience(s.rows);
    else if (s.name === "Education") resume.education = readEducation(s.rows);
  }

  const sideSize = Math.max(...side.map((r) => r.size), 0);
  const { sections: boxes } = sectionsOf(side, (r) => near(r.size, sideSize));
  for (const b of boxes) {
    const lines = b.rows.map((r) => r.text);
    if (b.name === "Contact") readContact(b.rows, resume);
    else if (b.name === "Top Skills") resume.skills = lines.map((name) => ({ name }));
    else if (b.name === "Languages")
      resume.languages = lines.map((l) => {
        const m = l.match(/^(.*?)\s*\((.*)\)$/);
        return m ? { language: m[1], fluency: m[2] } : { language: l };
      });
    else if (b.name === "Certifications") resume.certificates = lines.map((name) => ({ name }));
    else if (b.name === "Honors-Awards") resume.awards = lines.map((title) => ({ title }));
    else if (b.name === "Publications") resume.publications = lines.map((name) => ({ name }));
  }
  resume.meta = { dokimasia: { source: "linkedin" } };
  return resume;
};
