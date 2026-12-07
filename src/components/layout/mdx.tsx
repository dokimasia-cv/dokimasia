/**
 * @file src/components/layout/mdx.tsx
 * @desc Element styles for MDX pages; no typography plugin needed for a few documents.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { MDXComponents } from "mdx/types";
import { LINK } from "@/components/ui/styles";
import { Link } from "@/i18n/navigation";
import { ArticleTitle } from "./article";

/** Styled elements MDX renders in place of the plain HTML ones. */
export const MDX_COMPONENTS: MDXComponents = {
  h1: (p) => <ArticleTitle {...p} />,
  h2: (p) => <h2 className="mt-g6 border-line border-t pt-g4 font-semibold text-base" {...p} />,
  h3: (p) => <h3 className="mt-g5 font-semibold" {...p} />,
  p: (p) => <p className="mt-g3 leading-relaxed" {...p} />,
  ul: (p) => (
    <ul
      className="mt-g3 list-['-_'] space-y-g2 pl-[2ch] leading-relaxed marker:text-muted"
      {...p}
    />
  ),
  ol: (p) => (
    <ol
      className="mt-g3 list-decimal space-y-g2 pl-[3ch] leading-relaxed marker:text-muted"
      {...p}
    />
  ),
  // Internal links go through the locale Link, which adds the locale and the Pages base path.
  a: ({ href = "", ...p }) =>
    href.startsWith("/") ? (
      <Link className={LINK} href={href} {...p} />
    ) : (
      <a className={LINK} href={href} target="_blank" rel="noreferrer" {...p} />
    ),
  strong: (p) => <strong className="font-semibold" {...p} />,
  // Fenced code blocks: the inline code style is undone for the code inside.
  pre: (p) => (
    <pre
      className="mt-g3 overflow-x-auto border border-line bg-surface p-g3 text-xs leading-relaxed [&_code]:border-0 [&_code]:bg-transparent [&_code]:p-0"
      {...p}
    />
  ),
  code: (p) => <code className="border border-line bg-surface px-g1 text-xs" {...p} />,
};
