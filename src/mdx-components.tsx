import type { MDXComponents } from "mdx/types";
import Link from "next/link";

const A = "text-accent underline decoration-1 underline-offset-2 hover:decoration-2";

// Styles for the legal pages; no typography plugin needed for two documents.
const components: MDXComponents = {
  h1: (p) => <h1 className="font-semibold text-xl tracking-tight" {...p} />,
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
  // Internal links go through next/link so the Pages base path is added.
  a: ({ href = "", ...p }) =>
    href.startsWith("/") ? (
      <Link className={A} href={href} {...p} />
    ) : (
      <a className={A} href={href} target="_blank" rel="noreferrer" {...p} />
    ),
  strong: (p) => <strong className="font-semibold" {...p} />,
  code: (p) => <code className="border border-line bg-surface px-g1 text-xs" {...p} />,
};

export function useMDXComponents(): MDXComponents {
  return components;
}
