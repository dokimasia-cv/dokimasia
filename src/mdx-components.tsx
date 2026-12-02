import type { MDXComponents } from "mdx/types";
import Link from "next/link";

// Styles for the legal pages; no typography plugin needed for two documents.
const components: MDXComponents = {
  h1: (p) => <h1 className="text-lg" {...p} />,
  h2: (p) => <h2 className="mt-8 text-muted" {...p} />,
  p: (p) => <p className="mt-3 leading-relaxed" {...p} />,
  ul: (p) => <ul className="mt-3 list-disc space-y-1 pl-5" {...p} />,
  // Internal links go through next/link so the Pages base path is added.
  a: ({ href = "", ...p }) =>
    href.startsWith("/") ? <Link className="text-accent underline" href={href} {...p} /> : <a className="text-accent underline" href={href} target="_blank" rel="noreferrer" {...p} />,
  strong: (p) => <strong className="font-semibold" {...p} />,
  code: (p) => <code className="border border-line px-1 text-xs" {...p} />,
};

export function useMDXComponents(): MDXComponents {
  return components;
}
