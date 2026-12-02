import { yearOf } from "../parse/dates";
import type { Resume } from "../resume/types";
import { REGIONS } from "./region";
import { MONEY, SCALE } from "./text";
import type { Finding, GradeOptions } from "./types";

const FOUNDER = /\b(?:founder|co-founder|ceo|cto|owner|self-employed|freelance)\b/i;
const SENSITIVE = /\b(?:date of birth|dob|marital status|nationality|religion)\b/i;

function monthIndex(iso?: string): number | undefined {
  const y = yearOf(iso);
  if (y === undefined) return undefined;
  return y * 12 + (Number(iso!.slice(5, 7)) || 1) - 1;
}

export function flags(resume: Resume, opts: GradeOptions): Finding[] {
  const out: Finding[] = [];
  const flag = (id: string, message: string, evidence?: string) => out.push({ id, delta: 0, message, evidence });

  for (const w of resume.work ?? []) {
    const role = `${w.position ?? ""} ${w.name ?? ""}`;
    const text = [w.summary, ...(w.highlights ?? [])].join(" ");
    if (FOUNDER.test(role) && !MONEY.test(text) && !SCALE.test(text) && !/\d+\+?\s+clients/i.test(text)) {
      flag("founder-no-figures", "Founder/owner role with no revenue, users or client count. Recruiters will ask.", role.trim());
    }
  }

  // Gaps between consecutive jobs, ignoring anything still running.
  const spans = (resume.work ?? [])
    .map((w) => ({ w, start: monthIndex(w.startDate), end: w.endDate ? monthIndex(w.endDate) : Infinity }))
    .filter((s): s is { w: (typeof s)["w"]; start: number; end: number } => s.start !== undefined)
    .sort((a, b) => a.start - b.start);
  let reach = -Infinity;
  for (const s of spans) {
    if (reach !== -Infinity && s.start - reach > 6) {
      flag("gap", `Gap of ${s.start - reach} months before ${s.w.name ?? s.w.position}.`);
    }
    reach = Math.max(reach, s.end ?? reach);
  }

  if (opts.layout?.imageOnly) flag("scanned", "Looks scanned or image-only. Nothing could be read.");
  const sensitive = JSON.stringify(resume).match(SENSITIVE);
  if (sensitive) flag("personal-data", "Contains personal data (birth date, marital status or nationality).", sensitive[0]);
  const photoRule = REGIONS[opts.region].photo[opts.docType];
  if (photoRule === "neutral" && opts.layout?.hasPhoto) flag("photo", `Photo included. Norms vary in ${REGIONS[opts.region].label}.`);
  return out;
}
