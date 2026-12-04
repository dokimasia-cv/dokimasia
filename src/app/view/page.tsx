import type { Metadata } from "next";
import { NAME } from "@/lib/seo";
import { SharedView } from "./shared-view";

// Each link carries someone's resume, so none of them belongs in a search index.
export const metadata: Metadata = {
  title: `Shared resume · ${NAME}`,
  description: "A resume someone shared with you, graded in your browser.",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function Page() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:py-10">
      <h1 className="text-lg">shared resume</h1>
      <SharedView />
    </main>
  );
}
