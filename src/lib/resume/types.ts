/**
 * @file src/lib/resume/types.ts
 * @desc Types for the JSON Resume subset the app uses, plus the Dokimasia metadata stored
 *       under meta.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { ResumeLanguage } from "../lang";

export type DocType = "resume" | "cv";
export type Region =
  | "us"
  | "ca"
  | "uk"
  | "ie"
  | "dach"
  | "nl"
  | "nordics"
  | "fr"
  | "lt"
  | "baltics"
  | "pl"
  | "in"
  | "jp"
  | "au"
  | "sg";

export type Stage = "student" | "new-grad" | "early" | "changer" | "founder" | "experienced";

export type Profile = { network?: string; username?: string; url?: string };

export type Basics = {
  name?: string;
  label?: string;
  image?: string;
  email?: string;
  phone?: string;
  url?: string;
  summary?: string;
  location?: { city?: string; region?: string; countryCode?: string; address?: string };
  profiles?: Profile[];
};

export type Work = {
  name?: string;
  position?: string;
  location?: string;
  url?: string;
  startDate?: string;
  endDate?: string;
  summary?: string;
  highlights?: string[];
  /** Non-standard: client work nested under a consultancy or freelance role. */
  engagements?: Work[];
  /** Heading shown above `engagements`, e.g. "Select Client Engagements". */
  engagementsTitle?: string;
};

export type Education = {
  institution?: string;
  area?: string;
  studyType?: string;
  startDate?: string;
  endDate?: string;
  score?: string;
};

export type Skill = { name?: string; level?: string; keywords?: string[] };

export type Project = {
  name?: string;
  description?: string;
  url?: string;
  keywords?: string[];
  highlights?: string[];
  startDate?: string;
  endDate?: string;
};

export type Volunteer = {
  organization?: string;
  position?: string;
  url?: string;
  startDate?: string;
  endDate?: string;
  summary?: string;
  highlights?: string[];
};

export type Award = { title?: string; date?: string; awarder?: string; summary?: string };
export type Certificate = { name?: string; issuer?: string; date?: string; url?: string };
export type Publication = {
  name?: string;
  publisher?: string;
  releaseDate?: string;
  url?: string;
  summary?: string;
};
export type Language = { language?: string; fluency?: string };
export type Interest = { name?: string; keywords?: string[] };

/** Sections the renderers can order. */
export const SECTIONS = [
  "work",
  "projects",
  "skills",
  "education",
  "volunteer",
  "awards",
  "certificates",
  "publications",
  "languages",
  "interests",
] as const;
export type SectionKey = (typeof SECTIONS)[number];

export type Resume = {
  basics: Basics;
  work?: Work[];
  education?: Education[];
  skills?: Skill[];
  projects?: Project[];
  volunteer?: Volunteer[];
  awards?: Award[];
  certificates?: Certificate[];
  publications?: Publication[];
  languages?: Language[];
  interests?: Interest[];
  meta?: {
    dokimasia?: {
      docType?: DocType;
      region?: Region;
      stage?: Stage;
      /** Field profile to grade as. Guessed from titles and skills when unset. */
      field?: import("../grade/field").Field;
      /** The language to grade as. Guessed from the text when unset. */
      language?: ResumeLanguage;
      hasPhoto?: boolean;
      /** Where the resume came from, when that changes how it is read ("linkedin": a LinkedIn profile export). */
      source?: "linkedin";
      /** Order the sections appear in. Missing sections follow in the default order. */
      sectionOrder?: SectionKey[];
      /** Keywords rendered bold wherever they appear in prose. */
      emphasis?: string[];
      /** Extra GitHub orgs to include in the GitHub check. */
      githubOrgs?: string[];
      /** Target job for the match score: a snapshot listing or a pasted description. */
      job?: import("../jobs/types").JobTarget;
      /** Cover letters, one per job (see src/lib/letter/key.ts). */
      letters?: Record<string, { text: string; manager?: string }>;
      /** The look the PDF export uses. Custom templates carry their spec; the hash says if two exports match. */
      template?: import("@dokimasia/render").TemplateRef;
    };
    [key: string]: unknown;
  };
};
