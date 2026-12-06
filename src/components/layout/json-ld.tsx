/**
 * @file src/components/layout/json-ld.tsx
 * @desc Structured data for search engines.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import { jsonLd } from "@/lib/seo/meta";

/**
 * Renders a JSON-LD script tag. It is not executed, so postbuild leaves it out of the CSP hashes.
 * @param props - the object to serialise
 */
export const JsonLd = ({ data }: { data: object }) => {
  // biome-ignore lint/security/noDangerouslySetInnerHtml: jsonLd() escapes "<", so the JSON cannot close the script tag.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(data) }} />;
};
