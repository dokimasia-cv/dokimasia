"use client";

import "./globals.css";

// A crash in the root layout itself. Kept plain: the layout's header and fonts are not available here.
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
