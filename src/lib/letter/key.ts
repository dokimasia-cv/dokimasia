import type { JobTarget } from "../jobs/types";

/** One letter per job, kept with the resume. Kept apart from the tab so the main bundle stays small. */
export const letterKey = (job: JobTarget) =>
  job.id ?? `${job.company ?? ""}|${job.title}`.toLowerCase();
