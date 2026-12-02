"use client";

import { useEffect, useMemo, useState } from "react";
import { extractRequirements } from "@/lib/jobs/extract";
import type { JobListing } from "@/lib/jobs/types";
import type { Resume } from "@/lib/resume/types";

type Target = NonNullable<NonNullable<Resume["meta"]>["offerready"]>["job"];

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const INPUT = "w-full border border-line bg-bg px-2 py-1";
const BUTTON = "border border-line px-3 py-1 hover:border-fg disabled:opacity-40";

let cached: Promise<JobListing[]> | null = null;
function loadListings(): Promise<JobListing[]> {
  cached ??= fetch(`${BASE_PATH}/data/listings.json`).then((r) => (r.ok ? r.json() : []));
  return cached;
}

export function JobPicker({ value, onChange }: { value?: Target; onChange: (job: Target | undefined) => void }) {
  const [listings, setListings] = useState<JobListing[]>([]);
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState<"pick" | "paste">("pick");
  const [pasteTitle, setPasteTitle] = useState("");
  const [pasteText, setPasteText] = useState("");

  useEffect(() => {
    loadListings().then(setListings).catch(() => {});
  }, []);

  const shown = useMemo(() => {
    const q = query.toLowerCase();
    return listings.filter((l) => `${l.company} ${l.title} ${l.location ?? ""}`.toLowerCase().includes(q)).slice(0, 60);
  }, [listings, query]);

  if (value) {
    return (
      <div className="space-y-2">
        <p>
          {value.title}
          {value.company && <span className="text-muted"> · {value.company}</span>}
          {value.url && (
            <a className="ml-2 text-accent underline" href={value.url} target="_blank" rel="noreferrer">listing ↗</a>
          )}
        </p>
        <p className="text-xs text-muted">
          required: {value.req.required.join(", ") || "none named"}
          {value.req.preferred.length > 0 && ` · nice to have: ${value.req.preferred.join(", ")}`}
          {value.req.years && ` · ${value.req.years}+ years`}
          {value.req.seniority && ` · ${value.req.seniority}`}
        </p>
        <button type="button" className={BUTTON} onClick={() => onChange(undefined)}>clear job</button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <button type="button" className={`${BUTTON} ${mode === "pick" ? "border-fg" : "text-muted"}`} onClick={() => setMode("pick")}>pick a listing</button>
        <button type="button" className={`${BUTTON} ${mode === "paste" ? "border-fg" : "text-muted"}`} onClick={() => setMode("paste")}>paste a job description</button>
      </div>
      {mode === "pick" ? (
        <>
          <input aria-label="Search listings" className={INPUT} placeholder={`search ${listings.length} listings`} value={query} onChange={(e) => setQuery(e.target.value)} />
          <ul className="max-h-72 overflow-y-auto border border-line">
            {shown.map((l) => (
              <li key={l.id}>
                <button
                  type="button"
                  className="w-full px-2 py-1 text-left hover:bg-line/40"
                  onClick={() => onChange({ id: l.id, title: l.title, company: l.company, url: l.url, req: l.req })}
                >
                  {l.title} <span className="text-muted">· {l.company}{l.location ? ` · ${l.location}` : ""}</span>
                </button>
              </li>
            ))}
          </ul>
          {listings[0]?.fetchedAt && <p className="text-xs text-muted">Snapshot from public job boards, {listings[0].fetchedAt}. Listings may have closed.</p>}
        </>
      ) : (
        <>
          <input aria-label="Job title" className={INPUT} placeholder="job title" value={pasteTitle} onChange={(e) => setPasteTitle(e.target.value)} />
          <textarea aria-label="Job description" className={INPUT} rows={8} placeholder="paste the full job description" value={pasteText} onChange={(e) => setPasteText(e.target.value)} />
          <button
            type="button"
            className={BUTTON}
            disabled={!pasteText.trim()}
            onClick={() => onChange({ title: pasteTitle || "Pasted job", req: extractRequirements(pasteTitle, pasteText) })}
          >
            use this job
          </button>
        </>
      )}
    </div>
  );
}
