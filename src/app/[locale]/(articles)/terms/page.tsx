/**
 * @file src/app/[locale]/(articles)/terms/page.tsx
 * @desc The terms page. Its text is content/<locale>/terms.mdx, so translators edit prose, not code.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import { setRequestLocale } from "next-intl/server";
import { loadContent } from "@/i18n/content";
import { ROUTES, routeMeta } from "@/lib/seo/meta";

export const generateMetadata = async ({ params }: PageProps<"/[locale]/terms">) =>
  routeMeta("terms", (await params).locale);

/**
 * Renders the locale's copy of the page, or the English one.
 */
const Page = async ({ params }: PageProps<"/[locale]/terms">) => {
  const { locale } = await params;
  setRequestLocale(locale);
  const Content = await loadContent(locale, "terms");
  return <Content />;
};

export default Page;
