/**
 * @file src/data/studies.ts
 * @desc The peer-reviewed studies behind the grader's weights, built from the research
 *       library (fixtures/private/research). Every entry was checked by DOI. Who each study looked
 *       at and what it found are text, under "studies" in messages/<locale>/sources.json.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import data from "./studies.json";

export type Study = {
  id: string;
  authors: string[];
  year: number;
  title: string;
  venue: string;
  doi: string;
  direction: string;
  rules: string[];
};

export const STUDIES: Study[] = data;

/**
 * Find the studies that back a grading rule.
 * @param ruleId - id of the rule
 * @returns the studies that list the rule
 */
export const studiesFor = (ruleId: string): Study[] => {
  return STUDIES.filter((s) => s.rules.includes(ruleId));
};

/**
 * Short citation for a study: first author's surname, "et al." when there are several authors, and the year.
 * @param s - the study
 * @returns text like "Smith et al. 2019"
 */
export const cite = (s: Study): string => {
  const first = s.authors[0]?.split(",")[0] ?? "";
  return `${first}${s.authors.length > 1 ? " et al." : ""} ${s.year}`;
};
