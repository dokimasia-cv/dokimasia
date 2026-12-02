import type { DocType, Region } from "../resume/types";

export type Finding = { id: string; delta: number; message: string; evidence?: string };
export type Score = { score: number; findings: Finding[] };

export type LayoutFacts = {
  pages: number;
  columns: boolean;
  contactInMargin: boolean;
  imageOnly: boolean;
  hasPhoto: boolean;
};

export type GradeOptions = { region: Region; docType: DocType; layout?: LayoutFacts; now?: number };

export type GradeResult = {
  ats?: Score;
  professionalism: Score;
  personality: Score;
  hirability: Score;
  larp: Score;
  flags: Finding[];
};

// Collects findings and turns them into a clamped score.
export class Tally {
  findings: Finding[] = [];
  constructor(private base: number) {}
  add(id: string, delta: number, message: string, evidence?: string) {
    this.findings.push({ id, delta: Math.round(delta * 10) / 10, message, evidence });
  }
  result(): Score {
    const total = this.findings.reduce((sum, f) => sum + f.delta, this.base);
    return { score: Math.max(0, Math.min(100, Math.round(total))), findings: this.findings };
  }
}
