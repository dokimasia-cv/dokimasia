/**
 * @file src/app/[locale]/(articles)/privacy/page.tsx
 * @desc The privacy page. Its text is content/<locale>/privacy.mdx, so translators edit prose, not code.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import { setRequestLocale } from "next-intl/server";
import { loadContent } from "@/i18n/content";
import { ROUTES, routeMeta } from "@/lib/seo/meta";

export const generateMetadata = async ({ params }: PageProps<"/[locale]/privacy">) =>
  routeMeta("privacy", (await params).locale);

/**
 * Renders the locale's copy of the page, or the English one.
 */
const Page = async ({ params }: PageProps<"/[locale]/privacy">) => {
  const { locale } = await params;
  setRequestLocale(locale);
  const Content = await loadContent(locale, "privacy");
  return <Content />;
};

export default Page;
