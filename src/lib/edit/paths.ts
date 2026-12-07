/**
 * @file src/lib/edit/paths.ts
 * @desc Turns resume field paths such as work[1].highlights[2] into plain labels, and
 *       walks and tests paths for the editor.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

/** English names; pages pass translated ones from "paths" in editor.json. */
export const SECTION: Record<string, string> = {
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
export const FIELD: Record<string, string> = {
  startDate: "start",
  endDate: "end",
  releaseDate: "date",
  url: "link",
  label: "headline",
  studyType: "degree",
  score: "grade",
  sectionOrder: "section order",
};

/**
 * Describe a resume path in words: "work[1].highlights[2]" reads as "experience 2, bullet 3". It is for people, so indexes count from one.
 * @param path - field path in the resume
 * @returns the readable label
 */
export const describePath = (
  path: string,
  name: (key: string) => string = (key) => SECTION[key] ?? FIELD[key] ?? key,
  item: (name: string, n: number) => string = (name, n) => `${name} ${n}`,
  sep = ", ",
): string => {
  const parts: string[] = [];
  for (const m of path.matchAll(/([A-Za-z]+)(?:\[(\d+)\])?/g)) {
    const [, key, index] = m;
    if (key === "meta" || key === "dokimasia") continue;
    parts.push(index === undefined ? name(key) : item(name(key), Number(index) + 1));
  }
  return parts.join(sep);
};

/**
 * Take the path one level up: "work[0].highlights[2]" becomes "work[0].highlights", then "work[0]", then "work", then "".
 * @param path - field path
 * @returns the parent path
 */
export const parentPath = (path: string): string => {
  return path.replace(/(?:\[\d+\]|\.?[A-Za-z]+)$/, "");
};

/**
 * Check whether a path is the root or sits inside it.
 * @param path - field path to test
 * @param root - path of the section or entry
 * @returns true when path is root or below it
 */
export const isUnder = (path: string, root: string) =>
  path === root || path.startsWith(`${root}.`) || path.startsWith(`${root}[`);
