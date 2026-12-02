import type { Metadata } from "next";
import { Session } from "@/components/oa/session";
import { BRIEFS, findBrief } from "@/lib/oa/briefs";
import { CUSTOM_ID } from "@/lib/oa/custom";

type Props = { params: Promise<{ id: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return [...BRIEFS.map((b) => ({ id: b.id })), { id: CUSTOM_ID }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: `${findBrief(id)?.title ?? "Your own brief"} · take-home practice · OfferReady` };
}

export default async function OaSessionPage({ params }: Props) {
  const { id } = await params;
  return (
    <main className="mx-auto max-w-6xl px-4 pb-8 pt-6 sm:pt-8">
      <Session briefId={id} />
    </main>
  );
}
