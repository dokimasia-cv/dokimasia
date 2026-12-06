/**
 * @file src/app/sitemap.ts
 * @desc The sitemap.xml entries: every route in ROUTES plus one page per take-home brief,
 *       each with its source's last modified date.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import type { MetadataRoute } from "next";
import { BRIEFS } from "@/lib/oa/briefs";
import { lastModified } from "@/lib/seo/lastmod";
import { ROUTES, url } from "@/lib/seo/meta";

export const dynamic = "force-static";

/**
 * List every public URL with the date its source last changed.
 * @returns the sitemap entries
 */
const sitemap = (): MetadataRoute.Sitemap => {
  return [
    ...Object.values(ROUTES).map((r) => ({
      url: url(r.path),
      lastModified: lastModified(r.source),
    })),
    ...BRIEFS.map((b) => ({
      url: url(`oa/${b.id}/`),
      lastModified: lastModified(`src/lib/oa/briefs/`),
    })),
  ];
};

export default sitemap;
