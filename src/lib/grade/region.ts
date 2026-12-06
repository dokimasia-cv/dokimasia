/**
 * @file src/lib/grade/region.ts
 * @desc Per-region resume norms: photo expectations, page limits, date order and spelling


 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { DocType, Region, Stage } from "../resume/types";

export type PhotoRule = "expected" | "avoid" | "neutral";

export type RegionRules = {
  label: string;
  term: "resume" | "CV";
  photo: Record<DocType, PhotoRule>;
  // Birth date, marital status, nationality: a liability where it invites bias claims.
  personalDataHurts: boolean;
  pages: { early: number; experienced: number; cv: number };
  dates: "mdy" | "dmy";
  spelling: "us" | "gb";
};

// From Research/Grading Evidence.md (region norms table). Japan and India
// local formats (rirekisho, biodata) are out of scope: graded as international tech resumes.
export const REGIONS: Record<Region, RegionRules> = {
  us: {
    label: "United States",
    term: "resume",
    photo: { resume: "avoid", cv: "avoid" },
    personalDataHurts: true,
    pages: { early: 1, experienced: 2, cv: 4 },
    dates: "mdy",
    spelling: "us",
  },
  ca: {
    label: "Canada",
    term: "resume",
    photo: { resume: "avoid", cv: "avoid" },
    personalDataHurts: true,
    pages: { early: 2, experienced: 2, cv: 4 },
    dates: "dmy",
    spelling: "us",
  },
  uk: {
    label: "United Kingdom",
    term: "CV",
    photo: { resume: "avoid", cv: "avoid" },
    personalDataHurts: true,
    pages: { early: 2, experienced: 2, cv: 3 },
    dates: "dmy",
    spelling: "gb",
  },
  ie: {
    label: "Ireland",
    term: "CV",
    photo: { resume: "avoid", cv: "avoid" },
    personalDataHurts: true,
    pages: { early: 2, experienced: 2, cv: 3 },
    dates: "dmy",
    spelling: "gb",
  },
  dach: {
    label: "Germany / Austria / Switzerland",
    term: "CV",
    photo: { resume: "neutral", cv: "expected" },
    personalDataHurts: false,
    pages: { early: 2, experienced: 3, cv: 3 },
    dates: "dmy",
    spelling: "gb",
  },
  nl: {
    label: "Netherlands",
    term: "CV",
    photo: { resume: "neutral", cv: "neutral" },
    personalDataHurts: false,
    pages: { early: 2, experienced: 2, cv: 3 },
    dates: "dmy",
    spelling: "gb",
  },
  nordics: {
    label: "Nordics",
    term: "CV",
    photo: { resume: "neutral", cv: "neutral" },
    personalDataHurts: false,
    pages: { early: 2, experienced: 2, cv: 3 },
    dates: "dmy",
    spelling: "gb",
  },
  fr: {
    label: "France",
    term: "CV",
    photo: { resume: "neutral", cv: "expected" },
    personalDataHurts: false,
    pages: { early: 1, experienced: 2, cv: 2 },
    dates: "dmy",
    spelling: "gb",
  },
  lt: {
    label: "Lithuania",
    term: "CV",
    photo: { resume: "neutral", cv: "neutral" },
    personalDataHurts: false,
    pages: { early: 2, experienced: 2, cv: 3 },
    dates: "dmy",
    spelling: "gb",
  },
  baltics: {
    label: "Latvia / Estonia",
    term: "CV",
    photo: { resume: "neutral", cv: "neutral" },
    personalDataHurts: false,
    pages: { early: 2, experienced: 2, cv: 3 },
    dates: "dmy",
    spelling: "gb",
  },
  pl: {
    label: "Poland",
    term: "CV",
    photo: { resume: "neutral", cv: "neutral" },
    personalDataHurts: false,
    pages: { early: 2, experienced: 2, cv: 3 },
    dates: "dmy",
    spelling: "gb",
  },
  in: {
    label: "India",
    term: "resume",
    photo: { resume: "neutral", cv: "neutral" },
    personalDataHurts: false,
    pages: { early: 2, experienced: 3, cv: 3 },
    dates: "dmy",
    spelling: "gb",
  },
  jp: {
    label: "Japan",
    term: "resume",
    photo: { resume: "neutral", cv: "expected" },
    personalDataHurts: false,
    pages: { early: 2, experienced: 2, cv: 3 },
    dates: "mdy",
    spelling: "us",
  },
  au: {
    label: "Australia",
    term: "resume",
    photo: { resume: "avoid", cv: "avoid" },
    personalDataHurts: true,
    pages: { early: 2, experienced: 3, cv: 3 },
    dates: "dmy",
    spelling: "gb",
  },
  sg: {
    label: "Singapore",
    term: "resume",
    photo: { resume: "avoid", cv: "avoid" },
    personalDataHurts: true,
    pages: { early: 2, experienced: 2, cv: 3 },
    dates: "dmy",
    spelling: "gb",
  },
};

/**
 * Pick the page limit for a region, document type and career stage.
 * @param rules - the region's rules
 * @param stage - career stage
 * @param docType - resume or cv
 * @returns the most pages before the length rule fires
 */
export const maxPages = (rules: RegionRules, stage: Stage, docType: DocType): number => {
  if (docType === "cv") return rules.pages.cv;
  return stage === "experienced" ? rules.pages.experienced : rules.pages.early;
};

/**
 * Narrow an unknown value to a Region.
 * @param value - value to check, such as a saved setting
 * @returns true when it names a known region
 */
export const isRegion = (value: unknown): value is Region => {
  return typeof value === "string" && Object.hasOwn(REGIONS, value);
};
