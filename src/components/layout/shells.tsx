/**
 * @file src/components/layout/shells.tsx
 * @desc Page frames: the main element and width every page group uses.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { ReactNode } from "react";

/**
 * Frame for reading pages (rules, sources, certs, ats, privacy, terms): one
 * prose-width article. MDX typography comes from components/layout/mdx.tsx.
 */
export const ArticleShell = ({ children }: { children: ReactNode }) => (
  <main className="mx-auto max-w-6xl px-g4 py-g6 sm:py-g7">
    <article className="max-w-prose">{children}</article>
  </main>
);

/**
 * Frame for the tool pages (resume, oa practice, behavioral): full site width.
 */
export const ToolShell = ({ children }: { children: ReactNode }) => (
  <main className="mx-auto max-w-6xl px-g4 py-g5">{children}</main>
);
