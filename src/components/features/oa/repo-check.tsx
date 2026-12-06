/**
 * @file src/components/features/oa/repo-check.tsx
 * @desc The submission check: reads a public GitHub repository through the GitHub API and reports
 *       on its README, file names and commit list.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import { useState } from "react";
import { FindingList } from "@/components/features/grade/findings";
import { ScoreLine } from "@/components/features/grade/score-line";
import { Alert, Button, Field, HINT, Input, Loading, Panel, useToast } from "@/components/ui";
import { checkRepo, fetchRepo, parseRepoUrl, RepoError } from "@/lib/oa/repo-check";
import type { Attempt } from "@/lib/oa/types";
import { cx } from "@/lib/utils/cx";

type Saved = NonNullable<Attempt["repo"]>;

/**
 * Renders the repository URL form and, once checked, a score and the findings. The check runs in
 * the browser against the GitHub API.
 * @param props - the saved check and the save handler
 */
export const RepoCheck = ({ saved, onSave }: { saved?: Saved; onSave: (r: Saved) => void }) => {
  const toast = useToast();
  const [url, setUrl] = useState(saved?.url ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = async () => {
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
      toast(`checked ${target.owner}/${target.repo}`);
    } catch (e) {
      setError(
        e instanceof RepoError
          ? e.message
          : `Check failed: ${e instanceof Error ? e.message : String(e)}`,
      );
    } finally {
      setBusy(false);
    }
  };

  const score = saved
    ? Math.max(0, Math.min(100, 50 + saved.findings.reduce((s, f) => s + f.delta, 0)))
    : 0;
  const issues = saved?.findings.filter((f) => f.delta < 0).length ?? 0;
  const wins = saved?.findings.filter((f) => f.delta > 0).length ?? 0;

  return (
    <Panel title="submission check">
      <form
        className="flex flex-wrap items-end gap-g2"
        onSubmit={(e) => {
          e.preventDefault();
          run();
        }}
      >
        <Field label="public github repository" className="flex-1 basis-64">
          <Input
            placeholder="github.com/you/your-take-home"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
        </Field>
        <Button type="submit" disabled={!url.trim()} busy={busy}>
          {busy ? "checking" : saved ? "check again" : "check repo"}
        </Button>
      </form>
      <p className={cx(HINT, "mt-g2")}>
        Public repos only. Your browser asks the GitHub API directly (4 requests per check, 60 an
        hour per IP). It reads the README, file names and commit list. It does not read your code or
        scan file contents for secrets.
      </p>
      <Alert className="mt-g3">{error}</Alert>
      {busy && <Loading className="mt-g3">reading the repository</Loading>}
      {saved && !busy && (
        <div className="mt-g4 border-line border-t pt-g4">
          <div className="max-w-sm">
            <ScoreLine
              label="repo"
              score={score}
              hint={`${issues} ${issues === 1 ? "issue" : "issues"} · ${wins} ${wins === 1 ? "win" : "wins"}`}
            />
          </div>
          <p className="mt-g3 break-words text-muted text-xs">
            {saved.url} · checked {new Date(saved.checkedAt).toLocaleString()}
          </p>
          <div className="mt-g3">
            <FindingList findings={saved.findings} />
          </div>
        </div>
      )}
    </Panel>
  );
};
