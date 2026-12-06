/**
 * @file src/app/global-error.tsx
 * @desc Error boundary for the root layout itself, so it renders its own html and body.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import "./globals.css";

/**
 * Error screen for a crash in the root layout. Kept plain because the layout's header and fonts are not available here.
 * @param props - the thrown error and a retry callback
 */
const GlobalError = ({ error, retry }: { error: unknown; retry: () => void }) => {
  const detail = error instanceof Error ? error.message : String(error);
  return (
    <html lang="en">
      <body className="mx-auto max-w-prose space-y-g3 p-g5">
        <h1 className="font-semibold text-lg">Dokimasia hit an error.</h1>
        <p>Your saved resumes are still in this browser. Try again, or reload the page.</p>
        <p className="break-words text-xs">{detail}</p>
        <button type="button" className="border px-g3 py-g1" onClick={retry}>
          try again
        </button>
      </body>
    </html>
  );
};

export default GlobalError;
