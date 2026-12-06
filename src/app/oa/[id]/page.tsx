import type { Metadata } from "next";
import { Session } from "@/components/oa/session";
import { BRIEFS, findBrief } from "@/lib/oa/briefs";
import { CUSTOM_ID } from "@/lib/oa/custom";
import { pageMeta } from "@/lib/seo";

type Props = { params: Promise<{ id: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return [...BRIEFS.map((b) => ({ id: b.id })), { id: CUSTOM_ID }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const brief = findBrief(id);
  if (!brief)
    return { title: "Your own brief · take-home practice · Dokimasia", robots: { index: false } };
  const description =
    brief.summary.length > 160
      ? `${brief.summary.slice(0, 157).replace(/\s+\S*$/, "")}...`
      : brief.summary;
  return pageMeta({ path: `oa/${id}/`, title: `${brief.title} · take-home practice`, description });
}

export default async function OaSessionPage({ params }: Props) {
  const { id } = await params;
  return (
    <main className="mx-auto max-w-6xl px-g4 pt-g5 pb-g5 sm:pt-g5">
      <Session briefId={id} />
    </main>
  );
}
