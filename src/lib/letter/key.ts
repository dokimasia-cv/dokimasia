/**
 * @file src/lib/letter/key.ts
 * @desc Storage key that ties one cover letter to the job it is for.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { JobTarget } from "../jobs/types";

/** One letter per job, kept with the resume. Kept apart from the tab so the main bundle stays small. */
export const letterKey = (job: JobTarget) =>
  job.id ?? `${job.company ?? ""}|${job.title}`.toLowerCase();
