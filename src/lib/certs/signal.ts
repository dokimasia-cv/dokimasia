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

export type Requirement = { by: string; source: string; note?: string };

const DOD = {
  by: "DoD 8140 (some cyber roles)",
  source: "https://www.esd.whs.mil/Portals/54/Documents/DD/issuances/dodm/814003p.pdf",
  note: "Each role also accepts DoD training or a degree. Contractor ads still cite 8570 (DFARS 252.239-7001).",
};
const FINRA = "https://www.finra.org/registration-exams-ce/qualification-exams";
const NLC = {
  by: "State nursing licence",
  source: "https://nursecompact.com/index.htm",
  note: "Nurse Licensure Compact: 43 jurisdictions.",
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
    by: "State CPA licence for audit sign-off",
    source: "https://www.aicpa-cima.com/resources/download/uniform-accountancy-act",
    note: "Tax and advisory work don't need it.",
  },
  "finra-sie": { by: "FINRA Rule 1210", source: FINRA, note: "Corequisite for Series 7." },
  "finra-series-7": { by: "FINRA Rule 1220", source: FINRA },
  "finra-series-63": { by: "State securities rules (NASAA)", source: FINRA },
  "finra-series-65": {
    by: "State securities rules (NASAA)",
    source: FINRA,
    note: "Waived for CFP, ChFC, CFA, PFS and CIMA holders.",
  },
  "finra-series-66": { by: "State securities rules (NASAA)", source: FINRA },
  "nremt-emt": {
    by: "State EMS licence",
    source: "https://www.nremt.org/FAQ/FAQ",
    note: "48 states base licensure on NREMT.",
  },
  "ptcb-cpht": {
    by: "Many state pharmacy boards",
    source: "https://www.ptcb.org",
    note: "Rules differ by state.",
  },
  "cdl-class-a": {
    by: "FMCSA 49 CFR 383",
    source: "https://www.ecfr.gov/current/title-49/subtitle-B/chapter-III/subchapter-B/part-383",
  },
  "cdl-class-b": {
    by: "FMCSA 49 CFR 383",
    source: "https://www.ecfr.gov/current/title-49/subtitle-B/chapter-III/subchapter-B/part-383",
  },
  "journeyman-electrician": {
    by: "State electrician certification (e.g. CA Labor Code 108)",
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
