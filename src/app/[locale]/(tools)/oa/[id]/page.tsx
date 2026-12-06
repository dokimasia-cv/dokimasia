import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { Session } from "@/components/features/oa/session";
import { BRIEFS, findBrief } from "@/lib/oa/briefs";
import { CUSTOM_ID } from "@/lib/oa/custom";
import { pageMeta } from "@/lib/seo/meta";

type Props = PageProps<"/[locale]/oa/[id]">;

export const dynamicParams = false;

export const generateStaticParams = () => {
  return [...BRIEFS.map((b) => ({ id: b.id })), { id: CUSTOM_ID }];
};

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
  const { id } = await params;
  const brief = findBrief(id);
  if (!brief)
    return { title: "Your own brief · take-home practice · Dokimasia", robots: { index: false } };
  const description =
    brief.summary.length > 160
      ? `${brief.summary.slice(0, 157).replace(/\s+\S*$/, "")}...`
      : brief.summary;
  return pageMeta({ path: `oa/${id}/`, title: `${brief.title} · take-home practice`, description });
};

const OaSessionPage = async ({ params }: Props) => {
  const { id, locale } = await params;
  setRequestLocale(locale);
  return (
    <>
      <Session briefId={id} />
    </>
  );
};

export default OaSessionPage;
