"use client";

import { Button } from "@/components/ui";

// A crash inside a page. Saved resumes live in IndexedDB, so nothing is lost by retrying.
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  const detail = error instanceof Error ? error.message : String(error);
  return (
    <div role="alert" className="max-w-prose space-y-g3 py-g6">
      <h2 className="font-semibold text-lg">Something broke on this page.</h2>
      <p className="text-muted">
        Your saved resumes are still in this browser. Try again, or reload the page.
      </p>
      <p className="break-words text-muted text-xs">{detail}</p>
      <Button onClick={retry}>try again</Button>
    </div>
  );
}
