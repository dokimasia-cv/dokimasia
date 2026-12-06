import { execFileSync } from "node:child_process";

// Build-time only: the last commit date of a file, or the build time if git has no history for it.
export function lastModified(file: string): Date {
  try {
    const out = execFileSync("git", ["log", "-1", "--format=%cI", "--", file], {
      encoding: "utf8",
    }).trim();
    if (out) return new Date(out);
  } catch {}
  return new Date();
}
