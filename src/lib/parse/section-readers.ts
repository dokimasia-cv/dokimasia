/**
 * @file src/lib/parse/section-readers.ts
 * @desc Reads the lines of one section into resume entries: work, education, skills, projects and
 *       certificates.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { Award, Education, Project, Skill, Work } from "../resume/types";
import { parseDateRange } from "./dates";
import {
  BULLET,
  bodyText,
  clean,
  DEGREE_PREFIX,
  dateCell,
  type Entry,
  entries,
  headFields,
  INSTITUTION,
  LOCATION,
  ROLE,
  urlOf,
} from "./entries";
import type { Line } from "./lines";

// "Riverside, CA": a short city and a two-letter state, safe to cut off the end of a name.
const CITY_STATE = /^\p{Lu}[\p{L} .'-]{1,24},\s*\p{Lu}{2}$/u;

/**
 * Separate a position from a company when one field holds both.
 * @param text - the field text
 * @returns the position and, when found, the company
 */
const splitRole = (text: string): [string, string | undefined] => {
  const m = text.split(/\s+\|\s+|\s+@\s+|\s+at\s+/);
  if (m.length >= 2) return [m[0].trim(), m.slice(1).join(" ").trim()];
  // "Nexus AI, Co-Founder & CTO" or "Engineer, Acme".
  const c = text.match(/^(.+?),\s+(.+)$/);
  if (c) {
    if (ROLE.test(c[2]) && !ROLE.test(c[1])) return [c[2].trim(), c[1].trim()];
    if (ROLE.test(c[1]) && !ROLE.test(c[2])) return [c[1].trim(), c[2].trim()];
  }
  // "Acme Ltd- Software Engineer" or "Engineer - Acme".
  const d = text.match(/^(.+?)\s*[-–—]\s+(.+)$/);
  if (d) {
    if (ROLE.test(d[2]) && !ROLE.test(d[1])) return [d[2].trim(), d[1].trim()];
    if (ROLE.test(d[1]) && !ROLE.test(d[2])) return [d[1].trim(), d[2].trim()];
  }
  return [text, undefined];
};

/**
 * Read a work or volunteer section into entries, nesting engagements under the role above them.
 * @param lines - lines of the section
 * @returns work entries
 */
export const workFrom = (lines: Line[]): Work[] => {
  const out: Work[] = [];
  // A bare label ("Select Client Engagements") followed by indented entries
  // nests those entries under the role above it.
  let parent: { work: Work; x: number } | undefined;
  for (const entry of entries(lines)) {
    const work = workEntry(entry);
    if (entry.sameEmployer && out.length) {
      const prev = out[out.length - 1];
      work.position = [work.position, work.name].filter(Boolean).join(" ");
      work.name = prev.name;
      out.push(work);
      continue;
    }
    const x = entry.heads[0].x;
    if (Object.keys(work).length <= 1) {
      const host = out[out.length - 1];
      if (host && !entry.body.length && work.name) {
        host.engagementsTitle = work.name;
        parent = { work: host, x: Infinity };
      }
      continue;
    }
    if (parent && !work.position && (parent.x === Infinity || x >= parent.x - 2)) {
      if (parent.x === Infinity) parent.x = x;
      (parent.work.engagements ??= []).push(work);
      continue;
    }
    parent = undefined;
    out.push(work);
  }
  return out;
};

/**
 * Build one Work entry from its head and body: position, company, location, dates, summary, highlights and URL.
 * @param entry - the entry to read
 * @returns the work entry
 */
const workEntry = (entry: Entry): Work => {
  const { body } = entry;
  const { range, fields } = headFields(entry);
  let { location } = headFields(entry);
  const work: Work = {};
  const [a, b] = splitRole(fields[0] ?? "");
  if (b) {
    work.position = a;
    work.name = b;
  } else if (fields[1]) {
    // Two fields: whichever reads like a job title is the position.
    const titleFirst = ROLE.test(a) && !ROLE.test(fields[1]);
    work.position = titleFirst ? a : fields[1];
    work.name = titleFirst ? fields[1] : a;
  } else if (range && ROLE.test(a) && a.length <= 40 && !INSTITUTION.test(a)) {
    // "Babysitter — 2023 – Present": informal work with no employer is still a job title.
    work.position = a;
  } else {
    work.name = a;
  }
  // "Nexus AI – San Francisco, CA": a trailing location after a dash.
  const tail = work.name?.match(/^(.+?)\s+[–—-]\s+(.+)$/);
  if (tail && LOCATION.test(tail[2])) {
    work.name = tail[1];
    location ??= tail[2];
  }
  // "Sunny's Frozen Yogurt, Riverside, CA": a trailing city and state after a comma.
  const comma = work.name?.match(/^(.+?),\s+([^,]+,\s*[^,]+)$/);
  if (comma && CITY_STATE.test(comma[2])) {
    work.name = comma[1];
    location ??= comma[2];
  }
  if (location) work.location = location;
  if (range) {
    work.startDate = range.start;
    if (range.end) work.endDate = range.end;
  }
  const { summary, highlights, urls } = bodyText(body, entry.heads[0].x);
  if (summary) work.summary = summary;
  if (highlights.length) work.highlights = highlights;
  if (urls[0]) work.url = urls[0];
  return work;
};

// Undated blocks that each end in a bold institution ("Completed / BSc - Digital Solutions / **BPP**").
const STATUS = /^(?:partially\s+)?(?:completed|achieved|ongoing|in progress)\b\s*/i;
/**
 * Read undated blocks that each end in a bold institution, such as Completed, BSc - Digital Solutions, then the institution.
 * @param lines - lines of the education section
 * @returns education entries, or null when the section does not have that shape
 */
const closedBlocks = (lines: Line[]): Education[] | null => {
  if (lines.some((l) => dateCell(l)) || !lines.length || !lines[lines.length - 1].bold) return null;
  const out: Education[] = [];
  let block: string[] = [];
  for (const l of lines) {
    if (!l.bold) {
      block.push(clean(l.text));
      continue;
    }
    const notes = block
      .map((t) =>
        t
          .replace(STATUS, "")
          .replace(/^\(.*\)$/, "")
          .trim(),
      )
      .filter(Boolean);
    const edu: Education = { institution: clean(l.text) };
    if (notes[0]) edu.studyType = notes[0];
    out.push(edu);
    block = [];
  }
  return out;
};

/**
 * Read an education section into entries: institution, degree, field, dates and GPA.
 * @param lines - lines of the section
 * @returns education entries
 */
export const educationFrom = (lines: Line[]): Education[] => {
  const blocks = closedBlocks(lines);
  if (blocks) return blocks;
  return entries(lines).map((entry) => {
    const { range, fields } = headFields(entry);
    // "PhD Princeton University" -> "PhD", "Princeton University".
    const all = fields
      // "Riverside High School, Riverside, CA": drop the city and state before splitting.
      .map((f) => {
        const m = f.match(/^(.+?),\s+([^,]+,\s*[^,]+)$/);
        return m && CITY_STATE.test(m[2]) ? m[1] : f;
      })
      .flatMap((f) => f.split(/,\s*(?=\p{Lu})/u))
      .flatMap((f) => {
        const m = f.trim().match(DEGREE_PREFIX);
        return m && INSTITUTION.test(m[2]) ? [m[2], m[1]] : [f.trim()];
      });
    const institution = all.find((f) => INSTITUTION.test(f)) ?? all[0];
    const edu: Education = { institution };
    const rest = all.filter((f) => f !== institution);
    // A GPA or honours line under a high-school entry is not a degree.
    const under = entry.body[0]?.text;
    const degree = rest[0] ?? (under && !/^(?:GPA|grade|honou?r)/i.test(under) ? under : undefined);
    if (degree) {
      const m = degree.match(/^(.*?)\s+in\s+(.+)$/);
      if (m) {
        edu.studyType = m[1].trim();
        edu.area = m[2].replace(/[;,]\s*GPA.*$/i, "").trim();
      } else {
        edu.studyType = degree;
        if (rest[1] && !/^minor\b/i.test(rest[1])) edu.area = rest[1];
      }
    }
    if (range) {
      edu.startDate = range.start;
      if (range.end) edu.endDate = range.end;
    }
    const gpa = [...entry.heads, ...entry.body]
      .map((l) => l.text)
      .join(" ")
      .match(/\bGPA[:\s]*(\d\.\d{1,2})/i);
    if (gpa) edu.score = gpa[1];
    return edu;
  });
};

// "-React, Next.js" under "• Frontend": dash lines are the items of the bullet above.
const DASH_ITEM = /^\s*[-–]\s*/;
/**
 * Clean one skill keyword by removing a leading dash and a trailing etc.
 * @param k - the raw keyword
 * @returns the cleaned keyword
 */
const keyword = (k: string) => clean(k.replace(DASH_ITEM, "").replace(/\s+etc\.?$/i, ""));

/**
 * Read a skills section into groups. It handles label: item lists, bold label cells, and dash lines that belong to the bullet above.
 * @param lines - lines of the section
 * @returns skill groups
 */
export const skillsFrom = (lines: Line[]): Skill[] => {
  const out: Skill[] = [];
  for (const [i, line] of lines.entries()) {
    let name: string | undefined;
    let items: string[];
    const colon = line.text.match(/^([^:|]{2,30}):\s*(.+)$/);
    const label = /^[•●▪◦‣]\s*/.test(line.text) && DASH_ITEM.test(lines[i + 1]?.text ?? "");
    if (label) {
      out.push({ name: clean(line.text.replace(BULLET, "")), keywords: [] });
      continue;
    } else if (DASH_ITEM.test(line.text) && out.length) {
      items = line.text.replace(DASH_ITEM, "").split(/\s*[,|•·;]\s*/);
    } else if (/^\(.*\)$/.test(line.text.trim())) {
      // A wrapped parenthetical ("(Chrome Extensions)") belongs to the item above.
      continue;
    } else if (colon) {
      name = colon[1].trim();
      items = colon[2].split(/\s*[,|•·;]\s*/);
    } else if (line.cells.length > 2 && line.cells[0].bold) {
      name = line.cells[0].text;
      items = line.cells.slice(1).map((c) => c.text);
    } else {
      items = line.text.split(/\s*[,|•·;]\s*/);
    }
    const keywords = items.map(keyword).filter((k) => k && k.length < 40);
    if (!keywords.length) continue;
    const prev = out[out.length - 1];
    if (!name && prev) (prev.keywords ??= []).push(...keywords);
    else out.push({ name, keywords });
  }
  return out.filter((g) => g.keywords?.length || g.name);
};

const LIST_LINE = /^[\w.+#/ -]{1,25}(?:,\s*[\w.+#/ -]{1,25}){2,}$/;

/**
 * Read a projects section into entries with name, tech keywords, URL, dates, description and highlights.
 * @param lines - lines of the section
 * @returns projects
 */
export const projectsFrom = (lines: Line[]): Project[] => {
  return entries(lines).map((entry) => {
    const head = entry.heads[0];
    const body = [...entry.heads.slice(1), ...entry.body];
    const d = dateCell(head);
    const cells = head.cells.filter((_, i) => i !== d?.index).map((c) => c.text);
    // "Gitlytics | Python, Flask, React": name plus tech list.
    const [pname, ptech] = cells[0]?.split(/\s+\|\s+/) ?? [];
    const project: Project = { name: pname };
    if (ptech?.includes(",")) project.keywords = ptech.split(/,\s*/).map((k) => k.trim());
    const url = cells.slice(1).map(urlOf).find(Boolean);
    if (url) project.url = url;
    else if (cells[1]) project.description = cells[1];
    if (d) {
      project.startDate = d.range.start;
      if (d.range.end) project.endDate = d.range.end;
    }
    let rest = body;
    if (!project.keywords && rest[0] && LIST_LINE.test(rest[0].text)) {
      project.keywords = rest[0].text.split(/,\s*/).map((k) => k.trim());
      rest = rest.slice(1);
    }
    const { summary, highlights, urls } = bodyText(rest);
    if (summary)
      project.description = project.description ? `${project.description}. ${summary}` : summary;
    if (highlights.length) project.highlights = highlights;
    if (!project.url && urls[0]) project.url = urls[0];
    return project;
  });
};

/**
 * Read certificates. With bullets, each bullet is a certificate and the lines under it add its date.
 * @param lines - lines of the section
 * @returns certificates with optional dates
 */
export const certificatesFrom = (lines: Line[]): { name: string; date?: string }[] => {
  if (!lines.some((l) => BULLET.test(l.text)))
    return lines.map((l) => ({ name: clean(l.cells[0].text) })).filter((c) => c.name);
  const out: { name: string; date?: string }[] = [];
  for (const l of lines) {
    if (BULLET.test(l.text)) out.push({ name: clean(l.text.replace(BULLET, "")) });
    else {
      const last = out[out.length - 1];
      const date = l.text.match(
        /\b\d{1,2}\/\d{1,2}\/\d{4}\b|\b\d{4}-\d{2}\b|\b\d{1,2}\/\d{4}\b/,
      )?.[0];
      const range = date ? parseDateRange(date) : null;
      if (last && range?.start && !last.date) last.date = range.start;
    }
  }
  return out;
};

// The end of "AP Scholar, College Board": an awarding body, not part of the title.
const AWARDER =
  /\b(?:board|society|association|foundation|council|club|department|institute|academy|school|college|university|committee|league|federation|inc|ltd|llc|district|county)\.?$/i;

/**
 * Read awards. Each line is one award: the date ("2025", "(2024)", a leading year or a date
 * cell) and an awarding body after a comma come out of the title.
 * @param lines - lines of the section
 * @returns awards with title, and date and awarder when found
 */
export const awardsFrom = (lines: Line[]): Award[] =>
  lines.flatMap((l) => {
    // A place in the last cell ("Seoul, S.Korea", "Online") is where, not what.
    const last = clean(l.cells[l.cells.length - 1].text);
    const cells =
      l.cells.length > 1 && (LOCATION.test(last) || /^(?:online|virtual)$/i.test(last))
        ? l.cells.slice(0, -1)
        : l.cells;
    let text = clean(
      cells
        .map((c) => c.text)
        .join(" ")
        .replace(BULLET, ""),
    );
    let date: string | undefined;
    // "(2024)", "(2020 – 2023)", ", 2025" or "— June 2025" at the end; "2021 2nd Place" at the start.
    const tail = text.match(/[\s,(—–-]+([^,()—]*\d{4}[^,()]*)\)?$/);
    const tailRange = tail ? parseDateRange(tail[1]) : null;
    if (tail && tailRange?.start) {
      date = tailRange.start;
      text = clean(text.slice(0, tail.index));
    } else {
      const lead = text.match(/^(\d{4})\s+(?=\S)/);
      if (lead) {
        date = lead[1];
        text = text.slice(lead[0].length);
      }
    }
    if (!text) return [];
    const award: Award = { title: text };
    const parts = text.split(/,\s+/);
    if (parts.length === 2 && AWARDER.test(parts[1]) && !/\d/.test(parts[1])) {
      award.title = parts[0];
      award.awarder = parts[1];
    }
    if (date) award.date = date;
    return [award];
  });
