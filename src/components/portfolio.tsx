"use client";

import { useState } from "react";
import type { Score } from "@/lib/grade/types";
import { PROXY, fetchGithub, fetchSite, githubLogin } from "@/lib/portfolio/fetch";
import { gradeGithub, label, ownRepos } from "@/lib/portfolio/grade-github";
import { gradeSite } from "@/lib/portfolio/grade-site";
import type { GithubFacts, SiteFacts } from "@/lib/portfolio/types";
import type { Resume } from "@/lib/resume/types";
import { FindingList } from "./findings";
import { Panel } from "./panel";
import { rate } from "./scores";
import { Alert, Badge, Button, Empty, Field, HINT, Input, LINK, Meter } from "./ui";

type State<T> = { status: "idle" } | { status: "busy" } | { status: "error"; error: string } | { status: "done"; facts: T };

function ScoreLine({ label, score }: { label: string; score: Score }) {
  const r = rate(label, score.score);
  return (
    <div className="max-w-sm">
      <p className="flex items-baseline gap-2">
        <span className="mr-auto">{label}</span>
        <span className="text-lg font-semibold tabular-nums">{score.score}</span>
        <span className="text-muted">/100</span>
        <Badge tone={r.tone} className="min-w-[6ch] justify-center">{r.word}</Badge>
      </p>
      <Meter className="mt-1.5" value={score.score} tone={r.tone} label={`${label} score`} />
    </div>
  );
}

export function Portfolio({ resume, onChange }: { resume: Resume; onChange: (r: Resume) => void }) {
  const defaultGh = githubLogin(resume.basics.profiles?.find((p) => /github/i.test(p.network ?? p.url ?? ""))?.url ?? resume.basics.profiles?.find((p) => /github/i.test(p.network ?? ""))?.username);
  const [siteUrl, setSiteUrl] = useState(resume.basics.url ?? "");
  const [login, setLogin] = useState(defaultGh);
  const savedOrgs = resume.meta?.offerready?.githubOrgs ?? [];
  const [orgs, setOrgs] = useState(savedOrgs.join(", "));
  const [site, setSite] = useState<State<SiteFacts>>({ status: "idle" });
  const [gh, setGh] = useState<State<GithubFacts>>({ status: "idle" });

  async function checkSite() {
    setSite({ status: "busy" });
    try {
      setSite({ status: "done", facts: await fetchSite(siteUrl) });
    } catch (e) {
      setSite({ status: "error", error: e instanceof Error ? e.message : String(e) });
    }
  }

  async function checkGithub() {
    setGh({ status: "busy" });
    try {
      const list = orgs.split(/[\s,]+/).filter(Boolean);
      if (list.join() !== savedOrgs.join()) onChange({ ...resume, meta: { ...resume.meta, offerready: { ...resume.meta?.offerready, githubOrgs: list.length ? list : undefined } } });
      setGh({ status: "done", facts: await fetchGithub(githubLogin(login), list) });
    } catch (e) {
      setGh({ status: "error", error: e instanceof Error ? e.message : String(e) });
    }
  }

  return (
    <div className="space-y-8">
      <Panel title="portfolio site">
        {!PROXY ? (
          <Empty className="max-w-prose">The site check is not set up on this copy of OfferReady. It needs your own Cloudflare Worker: see worker/README.md in the repo.</Empty>
        ) : (
          <>
            <form className="flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); checkSite(); }}>
              <Field label="portfolio url" className="flex-1 basis-56">
                <Input placeholder="yoursite.com" inputMode="url" autoCapitalize="none" value={siteUrl} onChange={(e) => setSiteUrl(e.target.value)} />
              </Field>
              <Button type="submit" variant="primary" disabled={!siteUrl.trim()} busy={site.status === "busy"}>{site.status === "busy" ? "checking" : "check site"}</Button>
            </form>
            <p className={`${HINT} mt-2`}>The site address goes to our Cloudflare Worker, which loads the page and returns facts about it. Your resume stays in the browser.</p>
            {site.status === "error" && <Alert className="mt-3">{site.error}</Alert>}
            {site.status === "done" && (
              <div className="animate-enter mt-5 space-y-3 border-t border-line pt-4">
                <ScoreLine label="site" score={gradeSite(site.facts, resume)} />
                <p className="break-words text-xs text-muted">{site.facts.url} · {site.facts.status} · {site.facts.ms} ms · {Math.round(site.facts.bytes / 1000)} KB HTML</p>
                <FindingList findings={gradeSite(site.facts, resume).findings} />
              </div>
            )}
          </>
        )}
      </Panel>

      <Panel title="github">
        <form className="flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); checkGithub(); }}>
          <Field label="github username" className="flex-1 basis-56">
            <Input placeholder="username or github.com/username" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={login} onChange={(e) => setLogin(e.target.value)} />
          </Field>
          <Field label="orgs to include (optional)" className="flex-1 basis-56">
            <Input placeholder="comma separated" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={orgs} onChange={(e) => setOrgs(e.target.value)} />
          </Field>
          <Button type="submit" variant="primary" disabled={!login.trim()} busy={gh.status === "busy"}>{gh.status === "busy" ? "checking" : "check github"}</Button>
        </form>
        <p className={`${HINT} mt-2`}>Calls the public GitHub API straight from your browser, about 9 requests plus one per org. GitHub allows 60 an hour without a token. Public org memberships are added on their own; list private ones yourself.</p>
        {gh.status === "error" && <Alert className="mt-3">{gh.error}</Alert>}
        {gh.status === "done" && (
          <div className="animate-enter mt-5 space-y-3 border-t border-line pt-4">
            <ScoreLine label="github" score={gradeGithub(gh.facts, resume)} />
            <p className="text-xs text-muted">
              {gh.facts.user.public_repos} public repos · {ownRepos(gh.facts).length} yours or your orgs&apos;{gh.facts.orgs.length ? ` (${gh.facts.orgs.join(", ")})` : ""} · {gh.facts.user.followers} followers
            </p>
            <FindingList findings={gradeGithub(gh.facts, resume).findings} />
            <h3 className="pt-2 text-xs text-muted">top repos</h3>
            <ul className="space-y-1.5 text-xs">
              {ownRepos(gh.facts).slice(0, 6).map((r) => (
                <li key={r.html_url} className="max-w-prose break-words">
                  <a className={LINK} href={r.html_url} target="_blank" rel="noreferrer">{label(r, gh.facts.user.login)}</a>
                  <span className="text-muted"> · {r.language ?? "?"} · ★{r.stargazers_count}{r.readme === false ? " · no README" : ""}{r.description ? ` · ${r.description}` : ""}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Panel>
    </div>
  );
}
