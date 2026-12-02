import { liftEmphasis } from "../render/emphasis";
import type { PdfDoc } from "../pdf/types";
import type { Education, Project, Resume, SectionKey, Skill, Volunteer, Work } from "../resume/types";
import { parseDateRange, type DateRange } from "./dates";
import { splitColumns } from "./columns";
import { toLines, type Line } from "./lines";
import { bodySize, splitSections } from "./sections";

const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/;
const PHONE = /\+?\d[\d ().-]{7,}\d/;
const URL_RE = /^(?:https?:\/\/)?(?:www\.)?([a-z0-9-]+\.)+[a-z]{2,}(?:\/\S*)?$/i;
const BULLET = /^[•●▪◦‣∙·*–-]\s*/;
const SEPARATOR = /^[|•·,]$/;

const NETWORKS: Record<string, string> = { github: "GitHub", linkedin: "LinkedIn", gitlab: "GitLab", x: "X", twitter: "Twitter" };

const clean = (s: string) => s.replace(/^[·•|,\s]+|[·•|,\s]+$/g, "").trim();

function dateCell(line: Line): { range: DateRange; index: number } | null {
  for (let i = line.cells.length - 1; i >= 0; i--) {
    const range = parseDateRange(line.cells[i].text);
    if (range) return { range, index: i };
  }
  return null;
}

function urlOf(text: string): string | undefined {
  const t = text.trim();
  if (!URL_RE.test(t) || EMAIL.test(t)) return undefined;
  return t.startsWith("http") ? t : `https://${t}`;
}

function basicsFrom(header: Line[], resume: Resume, size: number) {
  const basics = resume.basics;
  if (!header.length) return;
  const nameLine = header.reduce((a, b) => (b.size > a.size ? b : a));
  basics.name = clean(nameLine.cells[0].text);

  const summary: string[] = [];
  for (const full of header) {
    // The name line can carry contact cells too (sb2nov: "Name | Email: ...").
    const line = full === nameLine ? { ...full, cells: full.cells.slice(1) } : full;
    if (!line.cells.length) continue;
    const parts = line.cells
      .flatMap((c) => c.text.split(/\s+[|•·]\s+|\s{2,}/))
      .map((p) => clean(p).replace(/^(?:e-?mail|mobile|phone|tel|cell|web(?:site)?|portfolio)\s*:\s*/i, ""))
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
      const [label, ...after] = line.cells[0].text.split(/\s+·\s+/);
      basics.label = clean(label);
      const rest = [...after, ...line.cells.slice(1).map((c) => c.text)].map(clean).filter(Boolean);
      if (rest.length) basics.location ??= { address: rest.join(", ") };
    } else {
      summary.push(line.text);
    }
  }
  if (summary.length) basics.summary = summary.join(" ");
}

// Groups lines into entries. An entry starts at a line with a date range,
// or at a bold line when the previous entry already has body text.
function isSubheading(line: Line): boolean {
  const letters = line.text.replace(/[^A-Za-z]/g, "");
  return line.bold && line.cells.length === 1 && letters.length > 2 && letters === letters.toUpperCase();
}

const LOCATION = /^(?:remote|hybrid|\p{Lu}[\p{L} .'-]+,\s*(?:\p{Lu}{2}|\p{Lu}[\p{L}.]+(?: \p{Lu}\p{Ll}+)*))$/u;
const DURATION = /^\d+\s+(?:years?|yrs?|months?|mos?)(?:\s+\d+\s+(?:months?|mos?))?$/i;
const DEGREE_PREFIX = /^(PhD|Ph\.D\.|MSc|MS|M\.S\.|MBA|MA|BSc|BS|B\.S\.|BA|BEng|MEng|AS|AA)\s+(.+)$/;
const ROLE = /\b(?:engineer|developer|intern|assistant|specialist|manager|analyst|lead|consultant|founder|co-founder|designer|scientist|researcher|director|associate|architect|administrator|technician|cto|ceo|officer|contractor|programmer|tutor|teacher|volunteer|fellow)\b/i;
const INSTITUTION = /\b(?:university|college|school|institute|academy|polytechnic|centre|center)\b/i;

// date: a range found on a bullet line (RenderCV puts dates beside the first bullet).
type Entry = { heads: Line[]; body: Line[]; date?: DateRange };

const endsInLocation = (l: Line) => l.cells.length >= 2 && LOCATION.test(clean(l.cells[l.cells.length - 1].text));

// Header fields of an entry: every head cell except dates and locations.
function headFields(entry: Entry) {
  let range: DateRange | undefined;
  let location: string | undefined;
  const fields: string[] = [];
  for (const line of entry.heads) {
    const d = dateCell(line);
    if (d && !range) range = d.range;
    line.cells.forEach((c, i) => {
      if (d && i === d.index) return;
      const t = clean(c.text);
      if (!t) return;
      if (LOCATION.test(t) && i > 0 && i === line.cells.length - 1) location ??= t;
      else fields.push(t);
    });
  }
  return { range: range ?? entry.date, location, fields };
}

// A second header line: "Company | City, ST" under "Title | Dates", or
// "Degree | Dates" under "University | City, ST" (Jake's resume and similar).
function isSecondHead(line: Line, head: Line): boolean {
  if (line.text.length > 90) return false;
  if (BULLET.test(line.text)) return false;
  const lineDate = !!dateCell(line);
  const headDate = !!dateCell(head);
  if (lineDate && !headDate) return endsInLocation(head);
  return !lineDate && endsInLocation(line);
}

function entries(lines: Line[]): Entry[] {
  const out: Entry[] = [];
  for (const line of lines) {
    const last = out[out.length - 1];
    if (last && !last.body.length && last.heads.length === 1 && isSecondHead(line, last.heads[0])) {
      last.heads.push(line);
      continue;
    }
    // sb2nov-style headers start with a bullet but end in a location: still a header.
    if (BULLET.test(line.text) && !endsInLocation(line)) {
      // Dates beside a bullet belong to the entry, not a new one.
      const d = dateCell(line);
      if (last && d && !last.date && !last.heads.some((h) => dateCell(h))) last.date = d.range;
      if (last) last.body.push(line);
      else out.push({ heads: [line], body: [] });
      continue;
    }
    const starts =
      dateCell(line) ||
      endsInLocation(line) ||
      (line.bold && !isSubheading(line) && line.cells[0].text.length < 80 && (!last || last.body.length > 0 || last.heads.length > 1));
    if (starts) out.push({ heads: [line], body: [] });
    else if (last) last.body.push(line);
    else out.push({ heads: [line], body: [] });
  }
  return out;
}

// Body lines become a summary (prose before the first bullet) and highlights.
function bodyText(body: Line[]): { summary?: string; highlights: string[]; urls: string[] } {
  const summary: string[] = [];
  const highlights: string[] = [];
  const urls: string[] = [];
  let inBullet = false;
  for (const line of body) {
    // Drop date and duration cells that sit beside bullets.
    const kept = line.cells.filter((c, i) => i === 0 || (!parseDateRange(c.text) && !DURATION.test(clean(c.text))));
    const text = kept.map((c) => c.text).join(" | ");
    if (!text) continue;
    const rich = kept.map((c) => c.rich ?? c.text).join(" | ");
    if (line.cells.length === 1 && urlOf(text)) {
      urls.push(urlOf(text)!);
      continue;
    }
    if (isSubheading(line)) continue;
    if (BULLET.test(text)) {
      highlights.push(rich.replace(BULLET, ""));
      inBullet = true;
    } else if (inBullet) {
      highlights[highlights.length - 1] += ` ${rich}`;
    } else {
      summary.push(rich);
    }
  }
  return { summary: summary.join(" ") || undefined, highlights, urls };
}

// Returns [position, company] when one field holds both.
function splitRole(text: string): [string, string | undefined] {
  const m = text.split(/\s+\|\s+|\s+@\s+|\s+at\s+/);
  if (m.length >= 2) return [m[0].trim(), m.slice(1).join(" ").trim()];
  // "Nexus AI, Co-Founder & CTO" or "Engineer, Acme".
  const c = text.match(/^(.+?),\s+(.+)$/);
  if (c) {
    if (ROLE.test(c[2]) && !ROLE.test(c[1])) return [c[2].trim(), c[1].trim()];
    if (ROLE.test(c[1]) && !ROLE.test(c[2])) return [c[1].trim(), c[2].trim()];
  }
  return [text, undefined];
}

function workFrom(lines: Line[]): Work[] {
  const out: Work[] = [];
  // A bare label ("Select Client Engagements") followed by indented entries
  // nests those entries under the role above it.
  let parent: { work: Work; x: number } | undefined;
  for (const entry of entries(lines)) {
    const work = workEntry(entry);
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
}

function workEntry(entry: Entry): Work {
  const { body } = entry;
  const { range, location, fields } = headFields(entry);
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
}

function educationFrom(lines: Line[]): Education[] {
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
    const gpa = [...entry.heads, ...entry.body].map((l) => l.text).join(" ").match(/\bGPA[:\s]*(\d\.\d{1,2})/i);
    if (gpa) edu.score = gpa[1];
    return edu;
  });
}

function skillsFrom(lines: Line[]): Skill[] {
  const out: Skill[] = [];
  for (const line of lines) {
    let name: string | undefined;
    let items: string[];
    const colon = line.text.match(/^([^:|]{2,30}):\s*(.+)$/);
    if (colon) {
      name = colon[1].trim();
      items = colon[2].split(/\s*[,|•·;]\s*/);
    } else if (line.cells.length > 2 && line.cells[0].bold) {
      name = line.cells[0].text;
      items = line.cells.slice(1).map((c) => c.text);
    } else {
      items = line.text.split(/\s*[,|•·;]\s*/);
    }
    const keywords = items.map(clean).filter((k) => k && k.length < 40);
    if (!keywords.length) continue;
    const prev = out[out.length - 1];
    if (!name && prev) prev.keywords!.push(...keywords);
    else out.push({ name, keywords });
  }
  return out;
}

const LIST_LINE = /^[\w.+#/ -]{1,25}(?:,\s*[\w.+#/ -]{1,25}){2,}$/;

function projectsFrom(lines: Line[]): Project[] {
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
    if (summary) project.description = project.description ? `${project.description}. ${summary}` : summary;
    if (highlights.length) project.highlights = highlights;
    if (!project.url && urls[0]) project.url = urls[0];
    return project;
  });
}

export function pdfToResume(doc: PdfDoc): Resume {
  return linesToResume(splitColumns(doc).flatMap(toLines));
}

const ORDERED: Partial<Record<string, SectionKey>> = { work: "work", education: "education", skills: "skills", projects: "projects", languages: "languages", certificates: "certificates", awards: "awards", volunteer: "volunteer" };

export function linesToResume(lines: Line[]): Resume {
  const { header, sections } = splitSections(lines);
  const resume: Resume = { basics: {} };
  basicsFrom(header, resume, bodySize(lines));

  for (const { name, lines: body } of sections) {
    if (!body.length) continue;
    switch (name) {
      case "summary":
        resume.basics.summary = [resume.basics.summary, body.map((l) => l.text).join(" ")].filter(Boolean).join(" ");
        break;
      case "work":
        (resume.work ??= []).push(...workFrom(body));
        break;
      case "volunteer":
        (resume.volunteer ??= []).push(...workFrom(body).map(({ name, position, url, startDate, endDate, summary, highlights }) => {
          const v: Volunteer = { organization: name, position, url, startDate, endDate, summary, highlights };
          return Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined)) as Volunteer;
        }));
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
        resume.languages = body.flatMap((l) => l.text.split(/\s*[,|•·]\s*/)).filter(Boolean).map((language) => ({ language }));
        break;
      case "certificates":
        resume.certificates = body.map((l) => ({ name: l.cells[0].text }));
        break;
      case "awards":
        resume.awards = body.map((l) => ({ title: l.cells[0].text }));
        break;
      default:
        break;
    }
  }
  // The order sections came in, so the renderers and the section-order check can use it.
  const order = [...new Set(sections.filter((s) => s.lines.length).map((s) => ORDERED[s.name]).filter((k): k is SectionKey => !!k))];
  if (order.length > 1) resume.meta = { offerready: { sectionOrder: order } };
  return liftEmphasis(resume);
}
