import type { PdfDoc } from "../pdf/types";
import type { Education, Project, Resume, Skill, Work } from "../resume/types";
import { parseDateRange, type DateRange } from "./dates";
import { toLines, type Line } from "./lines";
import { bodySize, splitSections } from "./sections";

const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/;
const PHONE = /\+?\d[\d ().-]{7,}\d/;
const URL_RE = /^(?:https?:\/\/)?(?:www\.)?([a-z0-9-]+\.)+[a-z]{2,}(?:\/\S*)?$/i;
const BULLET = /^[•●▪◦‣∙·*–-]\s*/;
const SEPARATOR = /^[|•·,]$/;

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
  for (const line of header) {
    if (line === nameLine) continue;
    const parts = line.cells.flatMap((c) => c.text.split(/\s+[|•·]\s+|\s{2,}/)).map(clean).filter(Boolean);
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
            network: network.charAt(0).toUpperCase() + network.slice(1),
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

function entries(lines: Line[]): { head: Line; body: Line[] }[] {
  const out: { head: Line; body: Line[] }[] = [];
  for (const line of lines) {
    const last = out[out.length - 1];
    const starts =
      dateCell(line) ||
      (line.bold && !isSubheading(line) && line.cells[0].text.length < 80 && (!last || last.body.length > 0));
    if (starts) out.push({ head: line, body: [] });
    else if (last) last.body.push(line);
    else out.push({ head: line, body: [] });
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
    const text = line.text;
    if (line.cells.length === 1 && urlOf(text)) {
      urls.push(urlOf(text)!);
      continue;
    }
    if (isSubheading(line)) continue;
    if (BULLET.test(text)) {
      highlights.push(text.replace(BULLET, ""));
      inBullet = true;
    } else if (inBullet) {
      highlights[highlights.length - 1] += ` ${text}`;
    } else {
      summary.push(text);
    }
  }
  return { summary: summary.join(" ") || undefined, highlights, urls };
}

function splitRole(text: string): [string, string | undefined] {
  const m = text.split(/\s+\|\s+|\s+@\s+|\s+at\s+/);
  if (m.length >= 2) return [m[0].trim(), m.slice(1).join(" ").trim()];
  return [text, undefined];
}

function workFrom(lines: Line[]): Work[] {
  return entries(lines).map(({ head, body }) => {
    const d = dateCell(head);
    const cells = head.cells.filter((_, i) => i !== d?.index).map((c) => c.text);
    const work: Work = {};
    const [a, b] = splitRole(cells[0] ?? "");
    if (b) {
      work.position = a;
      work.name = b;
    } else {
      work.name = a;
      if (cells[1]) work.position = cells[1];
    }
    if (d) {
      work.startDate = d.range.start;
      if (d.range.end) work.endDate = d.range.end;
    }
    const { summary, highlights, urls } = bodyText(body);
    if (summary) work.summary = summary;
    if (highlights.length) work.highlights = highlights;
    if (urls[0]) work.url = urls[0];
    return work;
  }).filter((w) => Object.keys(w).length > 1); // drop bare group labels
}

function educationFrom(lines: Line[]): Education[] {
  return entries(lines).map(({ head, body }) => {
    const d = dateCell(head);
    const cells = head.cells.filter((_, i) => i !== d?.index).map((c) => c.text);
    const parts = cells.join(", ").split(/,\s*/);
    const edu: Education = { institution: parts[0] };
    const rest = parts.slice(1).join(", ") || body[0]?.text;
    if (rest) {
      const m = rest.match(/^(.*?)(?:\s+in\s+|,\s*|\s+-\s+\w+,\s*)(.+)$/);
      if (m) {
        edu.studyType = m[1].trim();
        edu.area = m[2].trim();
      } else edu.studyType = rest;
    }
    if (d) {
      edu.startDate = d.range.start;
      if (d.range.end) edu.endDate = d.range.end;
    }
    const gpa = [head.text, ...body.map((l) => l.text)].join(" ").match(/\bGPA[:\s]*(\d\.\d{1,2})/i);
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
  return entries(lines).map(({ head, body }) => {
    const d = dateCell(head);
    const cells = head.cells.filter((_, i) => i !== d?.index).map((c) => c.text);
    const project: Project = { name: cells[0] };
    const url = cells.slice(1).map(urlOf).find(Boolean);
    if (url) project.url = url;
    else if (cells[1]) project.description = cells[1];
    if (d) {
      project.startDate = d.range.start;
      if (d.range.end) project.endDate = d.range.end;
    }
    let rest = body;
    if (rest[0] && LIST_LINE.test(rest[0].text)) {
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
  const lines = toLines(doc);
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
      case "volunteer":
        (resume.work ??= []).push(...workFrom(body));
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
  return resume;
}
