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
  [
    "summary",
    [
      "summary",
      "profile",
      "about",
      "about me",
      "professional summary",
      "objective",
      "bio",
      "background",
      "background information",
      "personal statement",
      "personal profile",
    ],
  ],
  [
    "work",
    [
      "experience",
      "work experience",
      "professional experience",
      "career",
      "employment",
      "work history",
      "employment history",
      "relevant experience",
      "technical experience",
      "research experience",
      "industry experience",
      "internships",
      "prior experience",
      "previous experience",
      "earlier experience",
      "earlier roles",
    ],
  ],
  [
    "education",
    [
      "education",
      "academics",
      "academic background",
      "qualifications",
      "academic qualifications",
      "education and training",
    ],
  ],
  [
    "skills",
    [
      "skills",
      "technical skills",
      "technologies",
      "tech stack",
      "core skills",
      "competencies",
      "tools",
      "programming skills",
      "skills & tools",
      "technical proficiencies",
      "languages and technologies",
      "skills summary",
    ],
  ],
  [
    "projects",
    [
      "projects",
      "select projects",
      "selected projects",
      "personal projects",
      "side projects",
      "open source",
      "portfolio",
      "technical projects",
      "academic projects",
    ],
  ],
  [
    "certificates",
    [
      "certifications",
      "certificates",
      "certification",
      "licenses",
      "licenses & certifications",
      "certifications & training",
      "certification training",
      "certifications training",
      "certifications and training",
    ],
  ],
  [
    "awards",
    [
      "awards",
      "honors",
      "achievements",
      "honors & awards",
      "awards & honors",
      "honors and awards",
      "awards and honors",
    ],
  ],
  ["languages", ["languages", "spoken languages"]],
  ["interests", ["interests", "hobbies"]],
  // Student activities fit JSON Resume's volunteer entries: an organisation, a role, dates, bullets.
  [
    "volunteer",
    [
      "volunteer",
      "volunteering",
      "volunteer experience",
      "volunteer work",
      "leadership",
      "leadership experience",
      "activities",
      "extracurricular activities",
      "extracurriculars",
      "extra-curricular activities",
      "student activities",
      "student organizations",
      "student organisations",
      "student involvement",
      "campus involvement",
      "involvement",
      "community service",
      "community involvement",
      "service",
      "clubs",
      "societies",
      "clubs and societies",
      "positions of responsibility",
    ],
  ],
  ["publications", ["publications", "papers", "research"]],
  // Known headings the model has no place for. Their lines are dropped, not glued onto the section above.
  [
    "other",
    [
      "coursework",
      "relevant coursework",
      "courses",
      "references",
      "additional information",
      "talks",
      "presentations",
      "patents",
      "teaching",
      "teaching experience",
      "committees",
      "writing",
      "memberships",
      "affiliations",
      "training",
    ],
  ],
];

const LOOKUP = new Map<string, SectionName>();
for (const [name, words] of NAMES) for (const w of words) LOOKUP.set(w.replace(/ /g, ""), name);

const normalise = (text: string): string => {
  // Spaces dropped so letter-spaced headings ("O P E N S O U R C E") still match.
  return text.toLowerCase().replace(/[^a-z&]/g, "");
};

// "Selected Honors", "Relevant Coursework": a qualifier in front of a known name.
const QUALIFIER = /^(?:selected|select|relevant|additional|notable|key|invited|other|recent)\s+/i;

// "Software Development Skills", "Additional/Infrastructure Skills": a short heading ending in "skills".
const SKILLS_TAIL = /^[\p{L}/&+ -]{0,40}\bskills$/iu;

const single = (t: string): SectionName | undefined => {
  return (
    LOOKUP.get(normalise(t)) ??
    LOOKUP.get(normalise(t.replace(QUALIFIER, ""))) ??
    (SKILLS_TAIL.test(t) ? "skills" : undefined)
  );
};

// "Leadership & Activities", "Education and Qualifications": two known names joined.
// Filed under the first one.
const lookup = (text: string): SectionName | undefined => {
  const t = text.trim();
  const found = single(t);
  if (found) return found;
  const parts = t.split(/\s*(?:&|\+|\/|,|\band\b)\s*/i).filter(Boolean);
  if (parts.length < 2 || parts.length > 3) return undefined;
  const names = parts.map(single);
  return names.every(Boolean) ? names[0] : undefined;
};

const styled = (text: string, bold: boolean, size: number, bodySize: number) => {
  const letters = text.replace(/[^A-Za-z]/g, "");
  const upper = letters.length > 0 && letters === letters.toUpperCase();
  return bold || upper || size > bodySize + 0.5;
};

export const headingName = (line: Line, bodySize: number): SectionName | null => {
  if (line.cells.length !== 1) return null;
  const name = lookup(line.text);
  return name && styled(line.text, line.bold, line.size, bodySize) ? name : null;
};

// Two headings side by side ("Certification ║ Education"): each names a column of the rows below.
const headingPair = (line: Line, bodySize: number): [SectionName, SectionName] | null => {
  if (line.cells.length !== 2) return null;
  const names = line.cells.map((c) =>
    styled(c.text, c.bold, c.size, bodySize) ? lookup(c.text) : undefined,
  );
  return names[0] && names[1] ? [names[0], names[1]] : null;
};

// Most common size, weighted by text length.
export const bodySize = (lines: Line[]): number => {
  const counts = new Map<number, number>();
  for (const l of lines) {
    const s = Math.round(l.size * 2) / 2;
    counts.set(s, (counts.get(s) ?? 0) + l.text.length);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 10;
};

export type Sections = { header: Line[]; sections: { name: SectionName; lines: Line[] }[] };

export const splitSections = (lines: Line[]): Sections => {
  const size = bodySize(lines);
  const out: Sections = { header: [], sections: [] };
  // Set while under a pair of headings: cells left of `at` go to `left`, the rest to `right`.
  let split: { left: Line[]; right: Line[]; at: number } | undefined;
  for (const line of lines) {
    const name = headingName(line, size);
    const pair = name ? null : headingPair(line, size);
    if (name) {
      out.sections.push({ name, lines: [] });
      split = undefined;
    } else if (pair) {
      const left = { name: pair[0], lines: [] as Line[] };
      const right = { name: pair[1], lines: [] as Line[] };
      out.sections.push(left, right);
      split = { left: left.lines, right: right.lines, at: (line.cells[0].x + line.cells[1].x) / 2 };
    } else if (split) {
      const at = split.at;
      const left = line.cells.filter((c) => c.x < at);
      const right = line.cells.filter((c) => c.x >= at);
      if (left.length) split.left.push(part(line, left));
      if (right.length) split.right.push(part(line, right));
    } else if (out.sections.length) out.sections[out.sections.length - 1].lines.push(line);
    else out.header.push(line);
  }
  return out;
};

const part = (line: Line, cells: Line["cells"]): Line => {
  if (cells.length === line.cells.length) return line;
  return {
    ...line,
    cells,
    text: cells.map((c) => c.text).join(" "),
    x: cells[0].x,
    size: Math.max(...cells.map((c) => c.size)),
    bold: cells.every((c) => c.bold),
  };
};

export const isKnownHeading = (text: string): boolean => {
  return lookup(text) !== undefined;
};
