/**
 * @file src/components/features/portfolio/portfolio.tsx
 * @desc The portfolio tab: checks of a portfolio site, a GitHub profile and a LinkedIn profile
 *       against the resume.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import { useState } from "react";
import { FindingList } from "@/components/features/grade/findings";
import { ScoreLine } from "@/components/features/grade/score-line";
import {
  Alert,
  Badge,
  Button,
  Empty,
  Field,
  FileButton,
  HINT,
  Input,
  LINK,
  Meter,
  Panel,
} from "@/components/ui";
import { fetchGithub, fetchSite, githubLogin, PROXY } from "@/lib/portfolio/fetch";
import { gradeGithub, label, ownRepos } from "@/lib/portfolio/grade-github";
import { gradeLinkedIn } from "@/lib/portfolio/grade-linkedin";
import { gradeSite } from "@/lib/portfolio/grade-site";
import type { GithubFacts, SiteFacts } from "@/lib/portfolio/types";
import type { Resume } from "@/lib/resume/types";
import { plural } from "@/lib/utils/text";

type State<T> =
  | { status: "idle" }
  | { status: "busy" }
  | { status: "error"; error: string }
  | { status: "done"; facts: T };

/**
 * Renders the three panels for the portfolio site, GitHub and LinkedIn, and fetches GitHub facts on
 * request.
 * @param props - the resume and the change handler
 */
export const Portfolio = ({
  resume,
  onChange,
}: {
  resume: Resume;
  onChange: (r: Resume) => void;
}) => {
  const defaultGh = githubLogin(
    resume.basics.profiles?.find((p) => /github/i.test(p.network ?? p.url ?? ""))?.url ??
      resume.basics.profiles?.find((p) => /github/i.test(p.network ?? ""))?.username,
  );
  const [siteUrl, setSiteUrl] = useState(resume.basics.url ?? "");
  const [login, setLogin] = useState(defaultGh);
  const savedOrgs = resume.meta?.dokimasia?.githubOrgs ?? [];
  const [orgs, setOrgs] = useState(savedOrgs.join(", "));
  const [site, setSite] = useState<State<SiteFacts>>({ status: "idle" });
  const [gh, setGh] = useState<State<GithubFacts>>({ status: "idle" });
  const [li, setLi] = useState<State<Resume>>({ status: "idle" });

  // Read in the browser like any upload; the profile is not saved.
  const checkLinkedIn = async (file: File | undefined) => {
    if (!file) return;
    setLi({ status: "busy" });
    try {
      const [{ extractPdf, MAX_PDF_BYTES }, { isLinkedIn, readLinkedIn }] = await Promise.all([
        import("@/lib/pdf/extract"),
        import("@/lib/parse/linkedin"),
      ]);
      if (file.size > MAX_PDF_BYTES)
        throw new Error(`That PDF is over ${MAX_PDF_BYTES / 1_000_000} MB.`);
      const doc = await extractPdf(await file.arrayBuffer());
      if (!isLinkedIn(doc))
        throw new Error(
          "That doesn't look like a LinkedIn profile export. Use Save to PDF on your profile.",
        );
      setLi({ status: "done", facts: readLinkedIn(doc) });
    } catch (e) {
      setLi({ status: "error", error: e instanceof Error ? e.message : String(e) });
    }
  };

  const checkSite = async () => {
    setSite({ status: "busy" });
    try {
      setSite({ status: "done", facts: await fetchSite(siteUrl) });
    } catch (e) {
      setSite({ status: "error", error: e instanceof Error ? e.message : String(e) });
    }
  };

  const checkGithub = async () => {
    setGh({ status: "busy" });
    try {
      const list = orgs.split(/[\s,]+/).filter(Boolean);
      if (list.join() !== savedOrgs.join())
        onChange({
          ...resume,
          meta: {
            ...resume.meta,
            dokimasia: { ...resume.meta?.dokimasia, githubOrgs: list.length ? list : undefined },
          },
        });
      setGh({ status: "done", facts: await fetchGithub(githubLogin(login), list) });
    } catch (e) {
      setGh({ status: "error", error: e instanceof Error ? e.message : String(e) });
    }
  };

  return (
    <div className="space-y-g5">
      <Panel title="portfolio site">
        {!PROXY ? (
          <Empty className="max-w-prose">
            The site check is not set up on this copy of Dokimasia. It needs your own Cloudflare
            Worker: see worker/README.md in the repo.
          </Empty>
        ) : (
          <>
            <form
              className="flex flex-wrap items-end gap-g2"
              onSubmit={(e) => {
                e.preventDefault();
                checkSite();
              }}
            >
              <Field label="portfolio url" className="flex-1 basis-56">
                <Input
                  placeholder="yoursite.com"
                  inputMode="url"
                  autoCapitalize="none"
                  value={siteUrl}
                  onChange={(e) => setSiteUrl(e.target.value)}
                />
              </Field>
              <Button
                type="submit"
                variant="primary"
                disabled={!siteUrl.trim()}
                busy={site.status === "busy"}
              >
                {site.status === "busy" ? "checking" : "check site"}
              </Button>
            </form>
            <p className={`${HINT} mt-g2`}>
              The site address goes to our Cloudflare Worker, which loads the page and returns facts
              about it. Your resume stays in the browser.
            </p>
            {site.status === "error" && <Alert className="mt-g3">{site.error}</Alert>}
            {site.status === "done" && (
              <div className="mt-g4 animate-enter space-y-g3 border-line border-t pt-g4">
                <ScoreLine
                  label="site"
                  score={gradeSite(site.facts, resume).score}
                  className="max-w-sm"
                />
                <p className="break-words text-muted text-xs">
                  {site.facts.url} · {site.facts.status} · {site.facts.ms} ms ·{" "}
                  {Math.round(site.facts.bytes / 1000)} KB HTML
                </p>
                <FindingList findings={gradeSite(site.facts, resume).findings} />
              </div>
            )}
          </>
        )}
      </Panel>

      <Panel title="github">
        <form
          className="flex flex-wrap items-end gap-g2"
          onSubmit={(e) => {
            e.preventDefault();
            checkGithub();
          }}
        >
          <Field label="github username" className="flex-1 basis-56">
            <Input
              placeholder="username or github.com/username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              value={login}
              onChange={(e) => setLogin(e.target.value)}
            />
          </Field>
          <Field label="orgs to include (optional)" className="flex-1 basis-56">
            <Input
              placeholder="comma separated"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              value={orgs}
              onChange={(e) => setOrgs(e.target.value)}
            />
          </Field>
          <Button
            type="submit"
            variant="primary"
            disabled={!login.trim()}
            busy={gh.status === "busy"}
          >
            {gh.status === "busy" ? "checking" : "check github"}
          </Button>
        </form>
        <p className={`${HINT} mt-g2`}>
          Calls the public GitHub API straight from your browser, about 9 requests plus one per org.
          GitHub allows 60 an hour without a token. Public org memberships are added on their own;
          list private ones yourself.
        </p>
        {gh.status === "error" && <Alert className="mt-g3">{gh.error}</Alert>}
        {gh.status === "done" && (
          <div className="mt-g4 animate-enter space-y-g3 border-line border-t pt-g4">
            <ScoreLine
              label="github"
              score={gradeGithub(gh.facts, resume).score}
              className="max-w-sm"
            />
            <p className="text-muted text-xs">
              {gh.facts.user.public_repos} public repos · {ownRepos(gh.facts).length} yours or your
              orgs&apos;{gh.facts.orgs.length ? ` (${gh.facts.orgs.join(", ")})` : ""} ·{" "}
              {gh.facts.user.followers} followers
            </p>
            <FindingList findings={gradeGithub(gh.facts, resume).findings} />
            <h3 className="pt-g2 text-muted text-xs">top repos</h3>
            <ul className="space-y-g2 text-xs">
              {ownRepos(gh.facts)
                .slice(0, 6)
                .map((r) => (
                  <li key={r.html_url} className="max-w-prose break-words">
                    <a className={LINK} href={r.html_url} target="_blank" rel="noreferrer">
                      {label(r, gh.facts.user.login)}
                    </a>
                    <span className="text-muted">
                      {" "}
                      · {r.language ?? "?"} · ★{r.stargazers_count}
                      {r.readme === false ? " · no README" : ""}
                      {r.description ? ` · ${r.description}` : ""}
                    </span>
                  </li>
                ))}
            </ul>
          </div>
        )}
      </Panel>

      <Panel title="linkedin">
        <div className="flex flex-wrap items-center gap-g2">
          <FileButton
            accept=".pdf,application/pdf"
            onFile={checkLinkedIn}
            busy={li.status === "busy"}
            variant="primary"
          >
            {li.status === "busy" ? "reading" : "check linkedin pdf"}
          </FileButton>
        </div>
        <p className={`${HINT} mt-g2 max-w-prose`}>
          LinkedIn has no public API for this, so use its own export: on a computer, open your
          profile, click Resources (or More), then Save to PDF. The file is read in this browser and
          not kept. It is checked on its own and against this resume, since recruiters open both.
        </p>
        {li.status === "error" && <Alert className="mt-g3">{li.error}</Alert>}
        {li.status === "done" && (
          <div className="mt-g4 animate-enter space-y-g3 border-line border-t pt-g4">
            <ScoreLine
              label="linkedin"
              score={gradeLinkedIn(li.facts, resume).score}
              className="max-w-sm"
            />
            <p className="text-muted text-xs">
              {li.facts.basics.name} · {plural((li.facts.work ?? []).length, "role")} ·{" "}
              {plural((li.facts.education ?? []).length, "school")}
            </p>
            <FindingList findings={gradeLinkedIn(li.facts, resume).findings} />
          </div>
        )}
      </Panel>
    </div>
  );
};
