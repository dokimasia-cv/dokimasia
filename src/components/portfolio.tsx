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

const INPUT = "min-w-0 flex-1 border border-edge bg-field px-2 py-1 outline-none focus:border-accent";
const BUTTON = "border border-edge px-3 py-1 hover:border-fg disabled:opacity-40";

type State<T> = { status: "idle" } | { status: "busy" } | { status: "error"; error: string } | { status: "done"; facts: T };

function ScoreLine({ label, score }: { label: string; score: Score }) {
  const cls = score.score >= 75 ? "text-good" : score.score >= 50 ? "text-warn" : "text-bad";
  return (
    <p className="text-base">
      {label} <span className={`tabular-nums ${cls}`}>{score.score}</span>
      <span className="text-muted">/100</span>
    </p>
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
          <p className="text-muted">The site check is not set up on this copy of OfferReady. It needs your own Cloudflare Worker: see worker/README.md in the repo.</p>
        ) : (
        <>
        <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); checkSite(); }}>
          <input aria-label="Portfolio URL" className={INPUT} placeholder="yoursite.com" value={siteUrl} onChange={(e) => setSiteUrl(e.target.value)} />
          <button type="submit" className={BUTTON} disabled={!siteUrl.trim() || site.status === "busy"}>{site.status === "busy" ? "checking…" : "check"}</button>
        </form>
        <p className="mt-2 text-xs text-muted">The site address goes to our Cloudflare Worker, which loads the page and returns facts about it. Your resume stays in the browser.</p>
        {site.status === "error" && <p role="alert" className="mt-3 text-bad">{site.error}</p>}
        {site.status === "done" && (
          <div className="mt-4 space-y-2">
            <ScoreLine label="site" score={gradeSite(site.facts, resume)} />
            <p className="text-xs text-muted">{site.facts.url} · {site.facts.status} · {site.facts.ms} ms · {Math.round(site.facts.bytes / 1000)} KB HTML</p>
            <FindingList findings={gradeSite(site.facts, resume).findings} />
          </div>
        )}
        </>
        )}
      </Panel>

      <Panel title="github">
        <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); checkGithub(); }}>
          <input aria-label="GitHub username" className={INPUT} placeholder="username or github.com/username" value={login} onChange={(e) => setLogin(e.target.value)} />
          <input aria-label="GitHub orgs" className={INPUT} placeholder="orgs to include, comma separated" value={orgs} onChange={(e) => setOrgs(e.target.value)} />
          <button type="submit" className={BUTTON} disabled={!login.trim() || gh.status === "busy"}>{gh.status === "busy" ? "checking…" : "check"}</button>
        </form>
        <p className="mt-2 text-xs text-muted">Calls the public GitHub API straight from your browser, about 9 requests plus one per org. GitHub allows 60 an hour without a token. Public org memberships are added on their own; list private ones yourself.</p>
        {gh.status === "error" && <p role="alert" className="mt-3 text-bad">{gh.error}</p>}
        {gh.status === "done" && (
          <div className="mt-4 space-y-2">
            <ScoreLine label="github" score={gradeGithub(gh.facts, resume)} />
            <p className="text-xs text-muted">
              {gh.facts.user.public_repos} public repos · {ownRepos(gh.facts).length} yours or your orgs&apos;{gh.facts.orgs.length ? ` (${gh.facts.orgs.join(", ")})` : ""} · {gh.facts.user.followers} followers
            </p>
            <FindingList findings={gradeGithub(gh.facts, resume).findings} />
            <ul className="mt-3 space-y-1 text-xs">
              {ownRepos(gh.facts).slice(0, 6).map((r) => (
                <li key={r.html_url}>
                  <a className="underline" href={r.html_url} target="_blank" rel="noreferrer">{label(r, gh.facts.user.login)}</a>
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
