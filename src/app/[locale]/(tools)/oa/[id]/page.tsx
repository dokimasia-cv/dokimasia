/**
 * @file src/app/[locale]/(tools)/oa/[id]/page.tsx
 * @desc A take-home practice session at /oa/[id]: one page per bundled brief, plus one for a
 *       custom brief the visitor writes.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Session } from "@/components/features/oa/session";
import { NAME } from "@/const/site";
import { Messages } from "@/i18n/provider";
import { BRIEF_IDS, loadBrief } from "@/lib/oa/briefs";
import { CUSTOM_ID } from "@/lib/oa/custom";
import { poolText } from "@/lib/oa/load";
import { pageMeta } from "@/lib/seo/meta";

type Props = PageProps<"/[locale]/oa/[id]">;

export const dynamicParams = false;

/**
 * List the session pages to prerender: one per bundled brief plus the custom-brief page.
 * @returns route params with an id each
 */
export const generateStaticParams = () => {
  return [...BRIEF_IDS.map((id) => ({ id })), { id: CUSTOM_ID }];
};

/**
 * Build the page metadata from the brief's title and summary, trimming the summary to 160 characters. The custom-brief page is kept out of the search index.
 * @param props - <Props> with the route params
 * @returns the page metadata
 */
export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
  const { id, locale } = await params;
  const brief = await loadBrief(id, locale);
  const t = await getTranslations({ locale, namespace: "oa.meta" });
  if (!brief) return { title: `${t("custom")} · ${NAME}`, robots: { index: false } };
  const description =
    brief.summary.length > 160
      ? `${brief.summary.slice(0, 157).replace(/\s+\S*$/, "")}...`
      : brief.summary;
  const alt = (await getTranslations({ locale, namespace: "seo" }))("imageAlt");
  return pageMeta({
    path: `oa/${id}/`,
    title: t("brief", { title: brief.title }),
    description,
    alt,
  });
};

/**
 * The practice session page for one brief, rendered by the client-side Session component.
 * @param props - <Props> with the route params
 */
const OaSessionPage = async ({ params }: Props) => {
  const { id, locale } = await params;
  setRequestLocale(locale);
  const brief = await loadBrief(id, locale);
  // Only the custom brief is built in the browser, so only it needs the shared pool's text.
  return (
    <Messages ns={["oa", "grade"]}>
      <Session briefId={id} brief={brief} pool={brief ? undefined : await poolText(locale)} />
    </Messages>
  );
};

export default OaSessionPage;
