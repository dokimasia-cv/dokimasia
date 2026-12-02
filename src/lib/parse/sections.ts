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
  ["work", ["experience", "work experience", "professional experience", "career", "employment", "work history", "employment history", "relevant experience", "technical experience", "research experience", "industry experience", "internships"]],
  ["education", ["education", "academics", "academic background"]],
  ["skills", ["skills", "technical skills", "technologies", "tech stack", "core skills", "competencies", "tools", "programming skills", "skills & tools", "technical proficiencies", "languages and technologies", "skills summary"]],
  ["projects", ["projects", "select projects", "selected projects", "personal projects", "side projects", "open source", "portfolio", "technical projects", "academic projects"]],
  ["certificates", ["certifications", "certificates", "licenses", "licenses & certifications"]],
  ["awards", ["awards", "honors", "achievements", "honors & awards", "awards & honors", "honors and awards", "awards and honors"]],
  ["languages", ["languages", "spoken languages"]],
  ["interests", ["interests", "hobbies"]],
  ["volunteer", ["volunteer", "volunteering", "volunteer experience"]],
  ["publications", ["publications", "papers", "research"]],
  // Known headings the model has no place for. Their lines are dropped, not glued onto the section above.
  ["other", ["coursework", "relevant coursework", "courses", "leadership", "leadership experience", "activities", "extracurricular activities", "extracurriculars", "references", "additional information", "talks", "presentations", "patents", "teaching", "teaching experience", "committees", "writing", "service", "memberships", "affiliations", "training"]],
];



const LOOKUP = new Map<string, SectionName>();
for (const [name, words] of NAMES) for (const w of words) LOOKUP.set(w.replace(/ /g, ""), name);

function normalise(text: string): string {
  // Spaces dropped so letter-spaced headings ("O P E N S O U R C E") still match.
  return text.toLowerCase().replace(/[^a-z&]/g, "");
}

// "Selected Honors", "Relevant Coursework": a qualifier in front of a known name.
const QUALIFIER = /^(?:selected|select|relevant|additional|notable|key|invited|other|recent)\s+/i;

function lookup(text: string): SectionName | undefined {
  return LOOKUP.get(normalise(text)) ?? LOOKUP.get(normalise(text.trim().replace(QUALIFIER, "")));
}

export function headingName(line: Line, bodySize: number): SectionName | null {
  if (line.cells.length !== 1) return null;
  const name = lookup(line.text);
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

export function isKnownHeading(text: string): boolean {
  return lookup(text) !== undefined;
}
