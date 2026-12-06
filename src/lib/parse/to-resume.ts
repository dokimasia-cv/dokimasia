/**
 * @file src/lib/parse/to-resume.ts
 * @desc Turns parsed PDF lines into a JSON Resume: contact details, work, education,
 *       skills, projects, certificates and the order of sections.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { PdfDoc } from "../pdf/types";
import { liftEmphasis } from "../render/emphasis";
import type {
  Education,
  Project,
  Resume,
  SectionKey,
  Skill,
  Volunteer,
  Work,
} from "../resume/types";
import { splitColumns } from "./columns";
import { type DateRange, parseDateRange, withoutDates } from "./dates";
import { type Line, toLines } from "./lines";
import { isLinkedIn, readLinkedIn } from "./linkedin";
import { bodySize, splitSections } from "./sections";

const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/;
const PHONE = /\+?\d[\d ().-]{7,}\d/;
const URL_RE = /^(?:https?:\/\/)?(?:www\.)?([a-z0-9-]+\.)+[a-z]{2,}(?:\/\S*)?$/i;
const BULLET = /^[•●▪◦‣∙·*–-]\s*/;
const SEPARATOR = /^[|•·,]$/;

const NETWORKS: Record<string, string> = {
  github: "GitHub",
  linkedin: "LinkedIn",
  gitlab: "GitLab",
  x: "X",
  twitter: "Twitter",
};

/**
 * Trim separators, bullets and whitespace from both ends of a string.
 * @param s - text to clean
 * @returns the cleaned text
 */
const clean = (s: string) => s.replace(/^[·•|,\s]+|[·•|,\s]+$/g, "").trim();

/**
 * Find the last cell on a line that holds a date range.
 * @param line - the line to search
 * @returns the range and its cell index, or null
 */
const dateCell = (line: Line): { range: DateRange; index: number } | null => {
  for (let i = line.cells.length - 1; i >= 0; i--) {
    const range = parseDateRange(line.cells[i].text);
    if (range) return { range, index: i };
  }
  return null;
};

/**
 * Read a bare web address, adding https when it has no scheme. Email addresses are not URLs.
 * @param text - cell text
 * @returns the URL, or undefined when the text is not one
 */
const urlOf = (text: string): string | undefined => {
  const t = text.trim();
  if (!URL_RE.test(t) || EMAIL.test(t)) return undefined;
  return t.startsWith("http") ? t : `https://${t}`;
};

/**
 * Fill the resume's basics from the header lines: name, email, phone, website, profiles, location, headline and summary.
 * @param header - lines before the first section heading
 * @param resume - the resume to fill in
 * @param size - the body font size
 */
const basicsFrom = (header: Line[], resume: Resume, size: number) => {
  const basics = resume.basics;
  if (!header.length) return;
  const nameLine = header.reduce((a, b) => (b.size > a.size ? b : a));
  // The name is the largest cell on that line: it can sit right of a contact cell ("Telephone: ... | Name").
  const nameIndex = nameLine.cells.reduce(
    (best, c, i) => (c.size > nameLine.cells[best].size ? i : best),
    0,
  );
  basics.name = clean(nameLine.cells[nameIndex].text);

  const summary: string[] = [];
  for (const full of header) {
    // The name line can carry contact cells too (sb2nov: "Name | Email: ...").
    const line =
      full === nameLine ? { ...full, cells: full.cells.filter((_, i) => i !== nameIndex) } : full;
    if (!line.cells.length) continue;
    const parts = line.cells
      .flatMap((c) => c.text.split(/\s+[|•·]\s+|\s{2,}/))
      .map((p) =>
        clean(p).replace(
          /^(?:e-?mail|mobile|phone|tel(?:ephone)?|cell|web(?:site)?|portfolio)\s*:\s*/i,
          "",
        ),
      )
      .filter(Boolean);
    const contact = parts.some((p) => EMAIL.test(p) || urlOf(p) || PHONE.test(p));
    if (contact) {
      for (const p of parts) {
        if (SEPARATOR.test(p)) continue;
        const email = p.match(EMAIL)?.[0];
        if (email) basics.email ??= email;
        else if (/github\.com|linkedin\.com|gitlab\.com|x\.com|twitter\.com/i.test(p)) {
          const url = urlOf(p) ?? p;
          const network = p.match(/(github|linkedin|gitlab|x|twitter)\.com/i)?.[1] ?? "";
          (basics.profiles ??= []).push({
            network: NETWORKS[network.toLowerCase()] ?? network,
            username: url.split("/").filter(Boolean).pop(),
            url,
          });
        } else if (urlOf(p)) basics.url ??= urlOf(p);
        else if (PHONE.test(p)) basics.phone ??= p.match(PHONE)?.[0];
        else basics.location ??= { address: p };
      }
    } else if (!basics.label && line.size >= size && summary.length === 0) {
      // The title can be any cell ("24 High St, Town | Senior Engineer"): prefer the one that reads like a job.
      const roleAt = line.cells.findIndex((c) => ROLE.test(c.text));
      const at = roleAt > 0 && !ROLE.test(line.cells[0].text) ? roleAt : 0;
      const [label, ...after] = line.cells[at].text.split(/\s+·\s+/);
      basics.label = clean(label);
      const rest = [...after, ...line.cells.filter((_, i) => i !== at).map((c) => c.text)]
        .map(clean)
        .filter(Boolean);
      if (rest.length) basics.location ??= { address: rest.join(", ") };
    } else {
      summary.push(line.text);
    }
  }
  if (summary.length) basics.summary = joinWrapped(summary);
};

/**
 * Say whether a line is an all-caps bold subheading inside a section, which is skipped rather than treated as content.
 * @param line - the line to test
 * @returns true for a subheading
 */
const isSubheading = (line: Line): boolean => {
  const letters = line.text.replace(/[^A-Za-z]/g, "");
  return (
    line.bold && line.cells.length === 1 && letters.length > 2 && letters === letters.toUpperCase()
  );
};

const LOCATION =
  /^(?:remote|hybrid|\p{Lu}[\p{L} .'-]+,\s*(?:\p{Lu}{2}|\p{Lu}[\p{L}.]+(?: \p{Lu}\p{Ll}+)*))$/u;
const DURATION = /^\d+\s+(?:years?|yrs?|months?|mos?)(?:\s+\d+\s+(?:months?|mos?))?$/i;
const DEGREE_PREFIX =
  /^(PhD|Ph\.D\.|MSc|MS|M\.S\.|MBA|MA|BSc|BS|B\.S\.|BA|BEng|MEng|AS|AA)\s+(.+)$/;
const ROLE =
  /\b(?:engineer|developer|intern|apprentice|trainee|assistant|specialist|manager|analyst|lead|consultant|founder|co-founder|designer|scientist|researcher|director|associate|architect|administrator|technician|cto|ceo|officer|contractor|programmer|tutor|teacher|volunteer|fellow)\b/i;
// "Tech Utilised: ...", "Stack: ...": a labelled line inside an entry, not a new entry.
const LABELLED = /^[\p{L} /&]{2,25}:\s/u;
const INSTITUTION =
  /\b(?:university|college|school|institute|academy|polytechnic|centre|center)\b/i;

// date: a range found on a bullet line (RenderCV puts dates beside the first bullet).
// sameEmployer: a "- Title dates" line under an entry, a later role at the same employer.
type Entry = { heads: Line[]; body: Line[]; date?: DateRange; sameEmployer?: boolean };

/**
 * Say whether a multi-cell line ends with a city and state or a remote marker.
 * @param l - the line to test
 * @returns true when the last cell is a location
 */
const endsInLocation = (l: Line) =>
  l.cells.length >= 2 && LOCATION.test(clean(l.cells[l.cells.length - 1].text));

/**
 * Collect an entry's header fields: every head cell except dates and locations, plus the date range and location.
 * @param entry - the entry to read
 * @returns the range, location and remaining fields
 */
const headFields = (entry: Entry) => {
  let range: DateRange | undefined;
  let location: string | undefined;
  const fields: string[] = [];
  for (const line of entry.heads) {
    const d = dateCell(line);
    if (d && !range) range = d.range;
    line.cells.forEach((c, i) => {
      const t = clean(d && i === d.index ? withoutDates(c.text.replace(BULLET, "")) : c.text);
      if (!t) return;
      if (LOCATION.test(t) && i > 0 && i === line.cells.length - 1) location ??= t;
      else fields.push(t);
    });
  }
  return { range: range ?? entry.date, location, fields };
};

/**
 * Say whether a line is a second header line, such as Company and City under Title and Dates, or Degree and Dates under University and City.
 * @param line - the candidate line
 * @param head - the entry's first head line
 * @returns true when it continues the head
 */
const isSecondHead = (line: Line, head: Line): boolean => {
  if (line.text.length > 90) return false;
  if (BULLET.test(line.text)) return false;
  const lineDate = !!dateCell(line);
  const headDate = !!dateCell(head);
  if (lineDate && !headDate) return endsInLocation(head);
  return !lineDate && endsInLocation(line);
};

/**
 * Group lines into entries. An entry starts at a line with a date range, or at a bold line when the previous entry already has body text.
 * @param lines - lines of one section
 * @returns the entries with head and body lines
 */
const entries = (lines: Line[]): Entry[] => {
  const out: Entry[] = [];
  for (const line of lines) {
    const last = out[out.length - 1];
    if (last && !last.body.length && last.heads.length === 1 && isSecondHead(line, last.heads[0])) {
      last.heads.push(line);
      continue;
    }
    // sb2nov-style headers start with a bullet but end in a location: still a header.
    if (BULLET.test(line.text) && !endsInLocation(line)) {
      const own = dateCell(line);
      if (
        own?.range.start &&
        last?.heads.some((h) => dateCell(h)) &&
        ROLE.test(line.text) &&
        line.text.length < 90
      ) {
        out.push({ heads: [line], body: [], sameEmployer: true });
        continue;
      }
      // Dates beside a bullet belong to the entry, not a new one.
      const d = dateCell(line);
      if (last && d && !last.date && !last.heads.some((h) => dateCell(h))) last.date = d.range;
      if (last) last.body.push(line);
      else out.push({ heads: [line], body: [] });
      continue;
    }
    // Company, title and dates each on their own line: the dates close the head, not open a new entry.
    const d = line.cells.length === 1 ? dateCell(line) : null;
    if (
      d &&
      withoutDates(line.text).length <= 30 &&
      last &&
      !last.date &&
      !last.heads.some((h) => dateCell(h)) &&
      last.body.length <= 1 &&
      last.body.every((l) => !BULLET.test(l.text) && l.text.length < 60)
    ) {
      last.heads.push(...last.body, line);
      last.body = [];
      continue;
    }
    const starts =
      dateCell(line) ||
      endsInLocation(line) ||
      (line.bold &&
        !isSubheading(line) &&
        !LABELLED.test(line.text) &&
        line.cells[0].text.length < 80 &&
        (!last || last.body.length > 0 || last.heads.length > 1));
    if (starts) out.push({ heads: [line], body: [] });
    else if (last) last.body.push(line);
    else out.push({ heads: [line], body: [] });
  }
  return out;
};

/**
 * Join wrapped lines. A word split at the line end (engi- then neering) is put back together, while large- then scale becomes largescale, which the spelling check reads as two words.
 * @param lines - text pieces in order
 * @returns one string
 */
export const joinWrapped = (lines: string[]): string => {
  return lines.reduce(
    (out, l) =>
      !out ? l : /\p{Ll}-$/u.test(out) && /^\p{Ll}/u.test(l) ? out.slice(0, -1) + l : `${out} ${l}`,
    "",
  );
};

/**
 * Split an entry's body lines into a summary (prose before the first bullet), highlights and bare URLs. Date and duration cells beside bullets are dropped.
 * @param body - the entry's body lines
 * @returns the summary, highlights and URLs
 */
const bodyText = (body: Line[]): { summary?: string; highlights: string[]; urls: string[] } => {
  const summary: string[] = [];
  const highlights: string[] = [];
  const urls: string[] = [];
  let inBullet = false;
  for (const line of body) {
    // Drop date and duration cells that sit beside bullets.
    const kept = line.cells.filter(
      (c, i) => i === 0 || (!parseDateRange(c.text) && !DURATION.test(clean(c.text))),
    );
    const text = kept.map((c) => c.text).join(" | ");
    if (!text) continue;
    const rich = kept.map((c) => c.rich ?? c.text).join(" | ");
    const url = line.cells.length === 1 ? urlOf(text) : undefined;
    if (url) {
      urls.push(url);
      continue;
    }
    if (isSubheading(line)) continue;
    if (BULLET.test(text)) {
      highlights.push(rich.replace(BULLET, ""));
      inBullet = true;
    } else if (inBullet) {
      highlights[highlights.length - 1] = joinWrapped([highlights[highlights.length - 1], rich]);
    } else {
      summary.push(rich);
    }
  }
  return { summary: joinWrapped(summary) || undefined, highlights, urls };
};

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
const workFrom = (lines: Line[]): Work[] => {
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
  } else {
    work.name = a;
  }
  // "Nexus AI – San Francisco, CA": a trailing location after a dash.
  const tail = work.name?.match(/^(.+?)\s+[–—-]\s+(.+)$/);
  if (tail && LOCATION.test(tail[2])) {
    work.name = tail[1];
    location ??= tail[2];
  }
  if (location) work.location = location;
  if (range) {
    work.startDate = range.start;
    if (range.end) work.endDate = range.end;
  }
  const { summary, highlights, urls } = bodyText(body);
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
const educationFrom = (lines: Line[]): Education[] => {
  const blocks = closedBlocks(lines);
  if (blocks) return blocks;
  return entries(lines).map((entry) => {
    const { range, fields } = headFields(entry);
    // "PhD Princeton University" -> "PhD", "Princeton University".
    const all = fields
      .flatMap((f) => f.split(/,\s*(?=\p{Lu})/u))
      .flatMap((f) => {
        const m = f.trim().match(DEGREE_PREFIX);
        return m && INSTITUTION.test(m[2]) ? [m[2], m[1]] : [f.trim()];
      });
    const institution = all.find((f) => INSTITUTION.test(f)) ?? all[0];
    const edu: Education = { institution };
    const rest = all.filter((f) => f !== institution);
    const degree = rest[0] ?? entry.body[0]?.text;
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
const skillsFrom = (lines: Line[]): Skill[] => {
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
const projectsFrom = (lines: Line[]): Project[] => {
  return entries(lines).map((entry) => {
    const head = entry.heads[0];
    const body = [...entry.heads.slice(1), ...entry.body];
    const d = dateCell(head);
    const cells = head.cells.filter((_, i) => i !== d?.index).map((c) => c.text);
    // "Gitlytics | Python, Flask, React": name plus tech list.
    const [pname, ptech] = cells[0]?.split(/\s+\|\s+/) ?? [];
    const project: Project = { name: pname };
    if (ptech && ptech.includes(",")) project.keywords = ptech.split(/,\s*/).map((k) => k.trim());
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
const certificatesFrom = (lines: Line[]): { name: string; date?: string }[] => {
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

/**
 * Parse an extracted PDF into a Resume, using the LinkedIn reader for LinkedIn exports and the general reader otherwise.
 * @param doc - the extracted PDF
 * @returns the parsed resume
 */
export const pdfToResume = (doc: PdfDoc): Resume => {
  if (isLinkedIn(doc)) return readLinkedIn(doc);
  return linesToResume(splitColumns(doc).flatMap(toLines));
};

const ORDERED: Partial<Record<string, SectionKey>> = {
  work: "work",
  education: "education",
  skills: "skills",
  projects: "projects",
  languages: "languages",
  certificates: "certificates",
  awards: "awards",
  volunteer: "volunteer",
};

/**
 * Split lines into sections and read each one into the matching part of a Resume, recording the order the sections came in.
 * @param lines - lines in reading order
 * @returns the parsed resume
 */
export const linesToResume = (lines: Line[]): Resume => {
  const { header, sections } = splitSections(lines);
  const resume: Resume = { basics: {} };
  basicsFrom(header, resume, bodySize(lines));

  for (const { name, lines: body } of sections) {
    if (!body.length) continue;
    switch (name) {
      case "summary":
        resume.basics.summary = [resume.basics.summary, joinWrapped(body.map((l) => l.text))]
          .filter(Boolean)
          .join(" ");
        break;
      case "work":
        (resume.work ??= []).push(...workFrom(body));
        break;
      case "volunteer":
        (resume.volunteer ??= []).push(
          ...workFrom(body).map(
            ({ name, position, url, startDate, endDate, summary, highlights }) => {
              const v: Volunteer = {
                organization: name,
                position,
                url,
                startDate,
                endDate,
                summary,
                highlights,
              };
              return Object.fromEntries(
                Object.entries(v).filter(([, x]) => x !== undefined),
              ) as Volunteer;
            },
          ),
        );
        break;
      case "education":
        (resume.education ??= []).push(...educationFrom(body));
        break;
      case "skills":
        (resume.skills ??= []).push(...skillsFrom(body));
        break;
      case "projects":
        (resume.projects ??= []).push(...projectsFrom(body));
        break;
      case "languages":
        resume.languages = body
          .flatMap((l) => l.text.split(/\s*[,|•·]\s*/))
          .filter(Boolean)
          .map((language) => ({ language }));
        break;
      case "certificates":
        (resume.certificates ??= []).push(...certificatesFrom(body));
        break;
      case "awards":
        resume.awards = body.map((l) => ({ title: l.cells[0].text }));
        break;
      default:
        break;
    }
  }
  // The order sections came in, so the renderers and the section-order check can use it.
  const order = [
    ...new Set(
      sections
        .filter((s) => s.lines.length)
        .map((s) => ORDERED[s.name])
        .filter((k): k is SectionKey => !!k),
    ),
  ];
  if (order.length > 1) resume.meta = { dokimasia: { sectionOrder: order } };
  return liftEmphasis(resume);
};
