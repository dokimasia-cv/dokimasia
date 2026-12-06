// Peer-reviewed studies behind the grader's weights. Built from the research
// library (fixtures/private/research); every entry was checked by DOI.
import data from "./studies.json";

export type Study = {
  id: string;
  authors: string[];
  year: number;
  title: string;
  venue: string;
  doi: string;
  population: string;
  finding: string;
  direction: string;
  rules: string[];
};

export const STUDIES: Study[] = data;

export const studiesFor = (ruleId: string): Study[] => {
  return STUDIES.filter((s) => s.rules.includes(ruleId));
};

export const cite = (s: Study): string => {
  const first = s.authors[0]?.split(",")[0] ?? "";
  return `${first}${s.authors.length > 1 ? " et al." : ""} ${s.year}`;
};
