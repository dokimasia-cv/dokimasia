"use client";

import { useState } from "react";
import { Panel } from "@/components/panel";
import { RepoError, checkRepo, fetchRepo, parseRepoUrl } from "@/lib/oa/repo-check";
import type { Attempt } from "@/lib/oa/types";
import { BUTTON, FindingLines, INPUT, scoreClass } from "./ui";

type Saved = NonNullable<Attempt["repo"]>;

export function RepoCheck({ saved, onSave }: { saved?: Saved; onSave: (r: Saved) => void }) {
  const [url, setUrl] = useState(saved?.url ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run() {
    const target = parseRepoUrl(url);
    if (!target) {
      setError("That does not look like a GitHub repository URL. Use github.com/owner/repo.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const { findings } = checkRepo(await fetchRepo(target.owner, target.repo));
      onSave({ url: url.trim(), checkedAt: Date.now(), findings });
    } catch (e) {
      setError(e instanceof RepoError ? e.message : `Check failed: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setBusy(false);
    }
  }

  const score = saved ? Math.max(0, Math.min(100, 50 + saved.findings.reduce((s, f) => s + f.delta, 0))) : 0;

  return (
    <Panel title="submission check">
      <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); run(); }}>
        <input aria-label="Public GitHub repository URL" className={`${INPUT} min-w-0 flex-1`} placeholder="github.com/you/your-take-home" value={url} onChange={(e) => setUrl(e.target.value)} />
        <button type="submit" className={BUTTON} disabled={!url.trim() || busy}>{busy ? "checking…" : "check repo"}</button>
      </form>
      <p className="mt-2 text-xs text-muted">Public repos only. Your browser asks the GitHub API directly (4 requests per check, 60 an hour per IP). It reads the README, file names and commit list. It does not read your code or scan file contents for secrets.</p>
      {error && <p role="alert" className="mt-3 text-bad">{error}</p>}
      {saved && !busy && (
        <div className="mt-4 space-y-2" aria-live="polite">
          <p className="text-base">
            repo <span className={`tabular-nums ${scoreClass(score)}`}>{score}</span>
            <span className="text-muted">/100</span>
          </p>
          <p className="text-xs text-muted">{saved.url} · checked {new Date(saved.checkedAt).toLocaleString()}</p>
          <FindingLines findings={saved.findings} />
        </div>
      )}
    </Panel>
  );
}
