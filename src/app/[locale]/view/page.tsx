/**
 * @file src/app/[locale]/view/page.tsx
 * @desc The /view page that opens a shared resume. The resume travels in the URL hash and is
 *       graded in the browser, and the page is kept out of search indexes.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { SharedView } from "@/components/features/share/shared-view";
import { NAME } from "@/const/site";
import { Messages } from "@/i18n/provider";

// Each link carries someone's resume, so none of them belongs in a search index.
export const metadata: Metadata = {
  title: `Shared resume · ${NAME}`,
  description: "A resume someone shared with you, graded in your browser.",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

/**
 * The shared-resume page, which renders the client-side SharedView.
 * @param props - <PageProps> for /[locale]/view, read for the locale
 */
const Page = async ({ params }: PageProps<"/[locale]/view">) => {
  setRequestLocale((await params).locale);
  return (
    <main className="mx-auto max-w-6xl px-g4 py-g5 sm:py-g6">
      <h1 className="text-lg">shared resume</h1>
      <Messages ns={["grade", "rules", "workspace", "editor"]}>
        <SharedView />
      </Messages>
    </main>
  );
};

export default Page;
