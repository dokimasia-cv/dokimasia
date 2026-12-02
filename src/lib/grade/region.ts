import type { DocType, Region } from "../resume/types";

type PhotoRule = "expected" | "avoid" | "neutral";

type RegionRules = {
  label: string;
  photo: Record<DocType, PhotoRule>;
  // Date of birth, marital status, nationality: a liability where hiring law forbids asking.
  personalDataHurts: boolean;
  maxPages: Record<DocType, number>;
};

export const REGIONS: Record<Region, RegionRules> = {
  us: { label: "US / Canada", photo: { resume: "avoid", cv: "avoid" }, personalDataHurts: true, maxPages: { resume: 2, cv: 4 } },
  uk: { label: "UK / Ireland", photo: { resume: "avoid", cv: "avoid" }, personalDataHurts: true, maxPages: { resume: 2, cv: 3 } },
  dach: { label: "Germany / Austria / Switzerland", photo: { resume: "neutral", cv: "expected" }, personalDataHurts: false, maxPages: { resume: 2, cv: 3 } },
  eu: { label: "Rest of Europe", photo: { resume: "neutral", cv: "neutral" }, personalDataHurts: false, maxPages: { resume: 2, cv: 3 } },
  apac: { label: "Asia-Pacific", photo: { resume: "neutral", cv: "neutral" }, personalDataHurts: false, maxPages: { resume: 2, cv: 3 } },
};
