/**
 * @file src/app/robots.ts
 * @desc The robots.txt rules: crawlers may index everything, and the sitemap is linked.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import type { MetadataRoute } from "next";
import { SITE } from "@/const/site";

export const dynamic = "force-static";

/**
 * Allow all crawlers and point them at the sitemap.
 * @returns the robots rules
 */
const robots = (): MetadataRoute.Robots => {
  return { rules: { userAgent: "*", allow: "/" }, sitemap: `${SITE}/sitemap.xml` };
};

export default robots;
