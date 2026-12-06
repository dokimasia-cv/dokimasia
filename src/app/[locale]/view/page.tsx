import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { SharedView } from "@/components/features/share/shared-view";
import { NAME } from "@/const/site";

// Each link carries someone's resume, so none of them belongs in a search index.
export const metadata: Metadata = {
  title: `Shared resume · ${NAME}`,
  description: "A resume someone shared with you, graded in your browser.",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

const Page = async ({ params }: PageProps<"/[locale]/view">) => {
  setRequestLocale((await params).locale);
  return (
    <main className="mx-auto max-w-6xl px-g4 py-g5 sm:py-g6">
      <h1 className="text-lg">shared resume</h1>
      <SharedView />
    </main>
  );
};

export default Page;
