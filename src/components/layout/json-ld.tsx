import { jsonLd } from "@/lib/seo/meta";

// Structured data for search engines. Not executed, so postbuild leaves it out of the CSP hashes.
export const JsonLd = ({ data }: { data: object }) => {
  // biome-ignore lint/security/noDangerouslySetInnerHtml: jsonLd() escapes "<", so the JSON cannot close the script tag.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(data) }} />;
};
