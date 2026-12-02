import { jsonLd } from "@/lib/seo";

// Structured data for search engines. Not executed, so postbuild leaves it out of the CSP hashes.
export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(data) }} />;
}
