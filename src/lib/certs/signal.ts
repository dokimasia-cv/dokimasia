/**
 * @file src/lib/certs/signal.ts
 * @desc Which certs a law or contract requires, and which certs stand in for each
 *       other. Only rules confirmed in an official source during the Dec 2026 research
 *       are here; every other cert is "valued". Research notes: Certifications
 *       Research, 2 Requirements.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

/** Where a requirement is published. Who requires it, and any note, are under "required" in certs.json. */
export type Requirement = { source: string };

const DOD = {
  source: "https://www.esd.whs.mil/Portals/54/Documents/DD/issuances/dodm/814003p.pdf",
};
const FINRA = "https://www.finra.org/registration-exams-ce/qualification-exams";
const NLC = {
  source: "https://nursecompact.com/index.htm",
};

export const REQUIRED: Record<string, Requirement> = {
  "comptia-a-plus": DOD,
  "comptia-network-plus": DOD,
  "comptia-security-plus": DOD,
  "comptia-cysa-plus": DOD,
  "comptia-securityx": DOD,
  "comptia-cloud-plus": DOD,
  "nclex-rn": NLC,
  "nclex-pn": NLC,
  cpa: {
    source: "https://www.aicpa-cima.com/resources/download/uniform-accountancy-act",
  },
  "finra-sie": { source: FINRA },
  "finra-series-7": { source: FINRA },
  "finra-series-63": { source: FINRA },
  "finra-series-65": {
    source: FINRA,
  },
  "finra-series-66": { source: FINRA },
  "nremt-emt": {
    source: "https://www.nremt.org/FAQ/FAQ",
  },
  "ptcb-cpht": {
    source: "https://www.ptcb.org",
  },
  "cdl-class-a": {
    source: "https://www.ecfr.gov/current/title-49/subtitle-B/chapter-III/subchapter-B/part-383",
  },
  "cdl-class-b": {
    source: "https://www.ecfr.gov/current/title-49/subtitle-B/chapter-III/subchapter-B/part-383",
  },
  "journeyman-electrician": {
    source: "https://www.dir.ca.gov/dlse/ecu/electricaltrade.html",
  },
};

// Holding any cert on the right satisfies a posting that asks for the one on the left.
export const EQUIVALENT: Record<string, string[]> = {
  "aapc-cpc": ["ahima-ccs"],
  "ahima-ccs": ["aapc-cpc"],
  "finra-series-63": ["finra-series-66"],
  "finra-series-65": ["finra-series-66", "cfa", "cfp"],
  "comptia-security-plus": ["comptia-cysa-plus", "comptia-securityx", "cissp"],
  "comptia-network-plus": ["ccna"],
  "cdl-class-b": ["cdl-class-a"],
  "nclex-pn": ["nclex-rn"],
};
