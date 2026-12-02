// JSON Resume (https://jsonresume.org/schema) subset plus OfferReady metadata.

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

export type Resume = {
  basics: Basics;
  work?: Work[];
  education?: Education[];
  skills?: Skill[];
  projects?: Project[];
  awards?: { title?: string; date?: string; summary?: string }[];
  certificates?: { name?: string; issuer?: string; date?: string }[];
  languages?: { language?: string; fluency?: string }[];
  interests?: { name?: string; keywords?: string[] }[];
  meta?: {
    offerready?: {
      docType?: DocType;
      region?: Region;
      stage?: Stage;
      hasPhoto?: boolean;
      /** Keywords rendered bold wherever they appear in prose. */
      emphasis?: string[];
      /** Extra GitHub orgs to include in the GitHub check. */
      githubOrgs?: string[];
      /** Target job for the match score: a snapshot listing or a pasted description. */
      job?: { id?: string; title: string; company?: string; url?: string; req: import("../jobs/types").JobRequirements };
    };
    [key: string]: unknown;
  };
};
