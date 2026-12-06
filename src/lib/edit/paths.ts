const SECTION: Record<string, string> = {
  basics: "contact",
  work: "experience",
  projects: "project",
  skills: "skill group",
  education: "education",
  volunteer: "volunteering",
  awards: "award",
  certificates: "certification",
  publications: "publication",
  languages: "language",
  interests: "interest",
  engagements: "client",
  profiles: "profile",
  highlights: "bullet",
  keywords: "item",
};
const FIELD: Record<string, string> = {
  startDate: "start",
  endDate: "end",
  releaseDate: "date",
  url: "link",
  label: "headline",
  studyType: "degree",
  score: "grade",
  sectionOrder: "section order",
};

// "work[1].highlights[2]" reads as "experience 2, bullet 3". For people, so indexes count from one.
export const describePath = (path: string): string => {
  const parts: string[] = [];
  for (const m of path.matchAll(/([A-Za-z]+)(?:\[(\d+)\])?/g)) {
    const [, key, index] = m;
    if (key === "meta" || key === "dokimasia") continue;
    const name = SECTION[key] ?? FIELD[key] ?? key;
    parts.push(index === undefined ? name : `${name} ${Number(index) + 1}`);
  }
  return parts.join(", ");
};

// The path one level up: "work[0].highlights[2]" > "work[0].highlights" > "work[0]" > "work" > "".
export const parentPath = (path: string): string => {
  return path.replace(/(?:\[\d+\]|\.?[A-Za-z]+)$/, "");
};

export const isUnder = (path: string, root: string) =>
  path === root || path.startsWith(`${root}.`) || path.startsWith(`${root}[`);
