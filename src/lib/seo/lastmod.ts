/**
 * @file src/lib/seo/lastmod.ts
 * @desc Last content change of a source file, for sitemap lastmod. Build time only.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { execFileSync } from "node:child_process";

/**
 * The last commit that added or changed a file's content. Renames and moves are
 * skipped (--follow with --diff-filter=AM), so reorganising code does not
 * re-date a page. Falls back to the build time when git has no history.
 * @param file - path from the repo root
 * @returns the commit date
 */
export const lastModified = (file: string): Date => {
  try {
    const out = execFileSync(
      "git",
      ["log", "-1", "--follow", "--diff-filter=AM", "--format=%cI", "--", file],
      {
        encoding: "utf8",
      },
    ).trim();
    if (out) return new Date(out);
  } catch {}
  return new Date();
};
