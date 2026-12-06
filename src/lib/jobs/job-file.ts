/**
 * @file src/lib/jobs/job-file.ts
 * @desc Reads a JSON Resume job file (jsonresume.org, MIT) into a JobTarget, and writes
 *       one back.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { CERT } from "../certs";
import { findSkill } from "../grade/skills";
import { safeHref } from "../portfolio/url";
import { extractRequirements } from "./extract";
import type { JobTarget, Seniority } from "./types";

export const MAX_JOB_BYTES = 200_000;

/**
 * Read a value as trimmed text, capped at 20,000 characters.
 * @param v - any value
 * @returns the text, or an empty string when it is not a string
 */
const str = (v: unknown) => (typeof v === "string" ? v.trim().slice(0, 20_000) : "");
/**
 * Read a value as a list of non-empty strings, keeping at most 200.
 * @param v - any value
 * @returns the strings, or an empty list when it is not an array
 */
const strs = (v: unknown) => (Array.isArray(v) ? v.slice(0, 200).map(str).filter(Boolean) : []);
const LEVEL: [RegExp, Seniority][] = [
  [/intern/i, "intern"],
  [/junior|entry|graduate/i, "junior"],
  [/mid/i, "mid"],
  [/staff|principal/i, "staff"],
  [/senior|lead/i, "senior"],
];

/** Parses the text of a job file. Throws a message fit to show when it is not one. */
export const parseJobFile = (text: string): JobTarget => {
  if (text.length > MAX_JOB_BYTES)
    throw new Error("That file is too large to be a job description.");
  let d: unknown;
  try {
    d = JSON.parse(text);
  } catch {
    throw new Error("That file is not valid JSON.");
  }
  if (!d || typeof d !== "object" || Array.isArray(d))
    throw new Error("That file is not a JSON Resume job.");
  const j = d as Record<string, unknown>;
  const title = str(j.title);
  if (!title) throw new Error("That job file has no title.");

  const skills = Array.isArray(j.skills) ? j.skills : [];
  const named = skills.flatMap((s) =>
    s && typeof s === "object"
      ? [str((s as Record<string, unknown>).name), ...strs((s as Record<string, unknown>).keywords)]
      : [],
  );
  const fromSkills = [
    ...new Set(named.map((n) => findSkill(n)?.name).filter((n): n is string => !!n)),
  ];
  const text2 = [
    str(j.description),
    "Requirements:",
    ...strs(j.qualifications),
    "Responsibilities:",
    ...strs(j.responsibilities),
  ].join("\n");
  const req = extractRequirements(title, text2);
  req.required = [...new Set([...fromSkills, ...req.required])];
  req.preferred = req.preferred.filter((p) => !req.required.includes(p));
  const level = LEVEL.find(([re]) => re.test(str(j.experience)))?.[1];
  if (level) req.seniority = level;

  const loc =
    j.location && typeof j.location === "object" ? (j.location as Record<string, unknown>) : {};
  // city/region/countryCode when given; else the free-text address, which toJobFile writes.
  const location =
    [str(loc.city), str(loc.region), str(loc.countryCode)].filter(Boolean).join(", ") ||
    str(loc.address) ||
    undefined;
  return {
    title,
    company: str(j.company) || undefined,
    url: safeHref(str(j.url), ["https:"]),
    location,
    remote: str(j.remote) === "Full" ? true : undefined,
    req,
  };
};

/** A JobTarget as a job-schema file. Only fields we know; requirements become skills. */
export const toJobFile = (t: JobTarget): object => {
  return {
    title: t.title,
    company: t.company,
    url: t.url,
    location: t.location ? { address: t.location } : undefined,
    remote: t.remote ? "Full" : undefined,
    experience: t.req.seniority,
    skills: [
      ...(t.req.required.length ? [{ name: "Required", keywords: t.req.required }] : []),
      ...(t.req.preferred.length ? [{ name: "Nice to have", keywords: t.req.preferred }] : []),
    ],
    qualifications: [
      t.req.years && `${t.req.years}+ years of experience`,
      t.req.degree && `Degree ${t.req.degree}`,
      ...(t.req.certs?.required ?? []).map((id) => CERT.get(id)?.name),
      ...(t.req.certs?.preferred ?? []).map(
        (id) => CERT.get(id) && `${CERT.get(id)?.name} preferred`,
      ),
    ].filter(Boolean),
    meta: { generator: "dokimasia" },
  };
};
