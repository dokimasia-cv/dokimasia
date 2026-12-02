import type { MetadataRoute } from "next";
import { BRIEFS } from "@/lib/oa/briefs";

export const dynamic = "force-static";

const SITE = "https://dokimasia.cc";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "sources/", "oa/", "privacy/", "terms/", ...BRIEFS.map((b) => `oa/${b.id}/`)];
  return pages.map((p) => ({ url: `${SITE}/${p}` }));
}
