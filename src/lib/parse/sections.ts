import type { Line } from "./lines";

export type SectionName =
  | "summary"
  | "work"
  | "education"
  | "skills"
  | "projects"
  | "certificates"
  | "awards"
  | "languages"
  | "interests"
  | "volunteer"
  | "publications"
  | "other";

const NAMES: [SectionName, string[]][] = [
  ["summary", ["summary", "profile", "about", "about me", "professional summary", "objective", "bio"]],
  ["work", ["experience", "work experience", "professional experience", "career", "employment", "work history", "employment history"]],
  ["education", ["education", "academics", "academic background"]],
  ["skills", ["skills", "technical skills", "technologies", "tech stack", "core skills", "competencies", "tools"]],
  ["projects", ["projects", "select projects", "selected projects", "personal projects", "side projects", "open source", "portfolio"]],
  ["certificates", ["certifications", "certificates", "licenses", "licenses & certifications"]],
  ["awards", ["awards", "honors", "achievements", "honors & awards"]],
  ["languages", ["languages", "spoken languages"]],
  ["interests", ["interests", "hobbies"]],
  ["volunteer", ["volunteer", "volunteering", "volunteer experience"]],
  ["publications", ["publications", "papers", "research"]],
];

const LOOKUP = new Map<string, SectionName>();
for (const [name, words] of NAMES) for (const w of words) LOOKUP.set(w.replace(/ /g, ""), name);

function normalise(text: string): string {
  // Spaces dropped so letter-spaced headings ("O P E N S O U R C E") still match.
  return text.toLowerCase().replace(/[^a-z&]/g, "");
}

export function headingName(line: Line, bodySize: number): SectionName | null {
  if (line.cells.length !== 1) return null;
  const name = LOOKUP.get(normalise(line.text));
  if (!name) return null;
  const letters = line.text.replace(/[^A-Za-z]/g, "");
  const upper = letters.length > 0 && letters === letters.toUpperCase();
  return line.bold || upper || line.size > bodySize + 0.5 ? name : null;
}

// Most common size, weighted by text length.
export function bodySize(lines: Line[]): number {
  const counts = new Map<number, number>();
  for (const l of lines) {
    const s = Math.round(l.size * 2) / 2;
    counts.set(s, (counts.get(s) ?? 0) + l.text.length);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 10;
}

export type Sections = { header: Line[]; sections: { name: SectionName; lines: Line[] }[] };

export function splitSections(lines: Line[]): Sections {
  const size = bodySize(lines);
  const out: Sections = { header: [], sections: [] };
  for (const line of lines) {
    const name = headingName(line, size);
    if (name) out.sections.push({ name, lines: [] });
    else if (out.sections.length) out.sections[out.sections.length - 1].lines.push(line);
    else out.header.push(line);
  }
  return out;
}
