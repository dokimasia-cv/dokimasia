import type { MetadataRoute } from "next";
import { BRIEFS } from "@/lib/oa/briefs";
import { lastModified } from "@/lib/seo/lastmod";
import { ROUTES, url } from "@/lib/seo/meta";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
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
}
