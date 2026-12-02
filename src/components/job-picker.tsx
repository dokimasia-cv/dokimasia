"use client";

import { useEffect, useMemo, useState } from "react";
import { extractRequirements } from "@/lib/jobs/extract";
import type { JobListing } from "@/lib/jobs/types";
import { safeHref } from "@/lib/portfolio/url";
import type { Resume } from "@/lib/resume/types";
import { Badge, Button, Empty, Field, HINT, Input, LINK, Loading, Textarea, cx } from "./ui";

type Target = NonNullable<NonNullable<Resume["meta"]>["offerready"]>["job"];

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const MODES = [
  { id: "pick", label: "pick a listing" },
  { id: "paste", label: "paste a description" },
] as const;

let cached: Promise<JobListing[]> | null = null;
function loadListings(): Promise<JobListing[]> {
  cached ??= fetch(`${BASE_PATH}/data/listings.json`).then((r) => (r.ok ? r.json() : [])).then((l) => (Array.isArray(l) ? l : []));
  return cached;
}

export function JobPicker({ value, onChange }: { value?: Target; onChange: (job: Target | undefined) => void }) {
  const [listings, setListings] = useState<JobListing[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState<"pick" | "paste">("pick");
  const [pasteTitle, setPasteTitle] = useState("");
  const [pasteText, setPasteText] = useState("");

  useEffect(() => {
    loadListings()
      .then((all) => {
        setListings(all);
        setStatus("ready");
      })
      .catch(() => setStatus("failed"));
  }, []);

  const shown = useMemo(() => {
    const q = query.toLowerCase();
    return listings.filter((l) => `${l.company} ${l.title} ${l.location ?? ""}`.toLowerCase().includes(q)).slice(0, 60);
  }, [listings, query]);

  if (value) {
    return (
      <div className="space-y-4">
        <div>
          <p className="text-base font-semibold">{value.title}</p>
          <p className="text-muted">
            {value.company ?? "pasted description"}
            {safeHref(value.url) && (
              <>
                {" · "}
                <a className={LINK} href={safeHref(value.url)} target="_blank" rel="noopener noreferrer">listing ↗</a>
              </>
            )}
          </p>
        </div>
        <dl className="space-y-3 border-t border-line pt-4">
          <div>
            <dt className="text-xs text-muted">required</dt>
            <dd className="mt-1 flex flex-wrap gap-1.5">
              {value.req.required.length ? value.req.required.map((k) => <Badge key={k} className="text-fg">{k}</Badge>) : <span className="text-muted">none named</span>}
            </dd>
          </div>
          {value.req.preferred.length > 0 && (
            <div>
              <dt className="text-xs text-muted">nice to have</dt>
              <dd className="mt-1 flex flex-wrap gap-1.5">
                {value.req.preferred.map((k) => <Badge key={k}>{k}</Badge>)}
              </dd>
            </div>
          )}
          {(value.req.years || value.req.seniority) && (
            <div>
              <dt className="text-xs text-muted">level</dt>
              <dd className="mt-1">{[value.req.years && `${value.req.years}+ years`, value.req.seniority].filter(Boolean).join(" · ")}</dd>
            </div>
          )}
        </dl>
        <p className={HINT}>The match score and its findings are on the grade tab.</p>
        <Button onClick={() => onChange(undefined)}>clear job</Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className={HINT}>Choose a job to add a match score to the grade tab.</p>
      <div role="group" aria-label="How to choose a job" className="flex flex-wrap gap-2">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            aria-pressed={mode === m.id}
            className={cx("min-h-10 cursor-pointer border px-3 sm:min-h-8", mode === m.id ? "border-fg bg-fg text-bg" : "border-line text-muted hover:border-fg hover:text-fg")}
            onClick={() => setMode(m.id)}
          >
            {m.label}
          </button>
        ))}
      </div>
      {mode === "pick" ? (
        <>
          <Field label={status === "ready" ? `search ${listings.length} listings` : "search listings"}>
            <Input type="search" placeholder="company, title or location" value={query} onChange={(e) => setQuery(e.target.value)} />
          </Field>
          {status === "loading" && <Loading>loading listings</Loading>}
          {status === "failed" && <Empty>Could not load the listings. Paste a job description instead.</Empty>}
          {status === "ready" && shown.length === 0 && <Empty>No listings match &quot;{query}&quot;. Paste the job description instead.</Empty>}
          {shown.length > 0 && (
            <ul className="max-h-96 divide-y divide-line overflow-y-auto border border-line">
              {shown.map((l) => (
                <li key={l.id}>
                  <button
                    type="button"
                    className="block min-h-10 w-full cursor-pointer px-3 py-2 text-left hover:bg-surface focus-visible:-outline-offset-2"
                    onClick={() => onChange({ id: l.id, title: l.title, company: l.company, url: l.url, req: l.req })}
                  >
                    <span className="block">{l.title}</span>
                    <span className="block text-xs text-muted">{l.company}{l.location ? ` · ${l.location}` : ""}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {listings[0]?.fetchedAt && <p className={HINT}>Snapshot from public job boards, {listings[0].fetchedAt}. Listings may have closed.</p>}
        </>
      ) : (
        <>
          <Field label="job title">
            <Input value={pasteTitle} onChange={(e) => setPasteTitle(e.target.value)} />
          </Field>
          <Field label="job description">
            <Textarea rows={10} placeholder="paste the full job description" value={pasteText} onChange={(e) => setPasteText(e.target.value)} />
          </Field>
          <Button
            variant="primary"
            disabled={!pasteText.trim()}
            onClick={() => onChange({ title: pasteTitle || "Pasted job", req: extractRequirements(pasteTitle, pasteText) })}
          >
            use this job
          </Button>
        </>
      )}
    </div>
  );
}
