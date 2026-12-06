/**
 * @file src/lib/jobs/types.ts
 * @desc Types for job listings, the requirements read from them, and the job a resume
 *       is matched against.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

export type Seniority = "intern" | "junior" | "mid" | "senior" | "staff";

export type JobRequirements = {
  /** Skill names from the built-in dictionary found in the requirements part. */
  required: string[];
  /** Skill names found in nice-to-have / preferred parts. */
  preferred: string[];
  /** Minimum years of experience asked for, if stated. */
  years?: number;
  seniority?: Seniority;
  degree?: "required" | "preferred";
  /** Cert ids (src/lib/certs) named in the requirements and nice-to-have parts. */
  certs?: { required: string[]; preferred: string[] };
};

export type JobListing = {
  id: string;
  company: string;
  title: string;
  location?: string;
  remote?: boolean;
  url?: string;
  source: "greenhouse" | "ashby" | "lever" | "pasted" | "file";
  fetchedAt?: string;
  /** The description `req` was read from. Left out of the shipped snapshot: the page only needs `req`. */
  text?: string;
  req: JobRequirements;
};

/** The job a resume is matched against, saved with the resume. Company facts are copied in when it is chosen, so grading needs no lookup. */
export type JobTarget = {
  id?: string;
  title: string;
  company?: string;
  url?: string;
  location?: string;
  remote?: boolean;
  /** The company's most-named skills from its own job posts (scripts/data/listings.ts). */
  stack?: string[];
  employees?: number;
  employeesAsOf?: string;
  req: JobRequirements;
};
