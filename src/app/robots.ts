import type { MetadataRoute } from "next";
import { SITE } from "@/const/site";

export const dynamic = "force-static";

const robots = (): MetadataRoute.Robots => {
  return { rules: { userAgent: "*", allow: "/" }, sitemap: `${SITE}/sitemap.xml` };
};

export default robots;
