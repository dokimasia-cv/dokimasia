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
import { Alert, Button, Empty, Field, FileButton, HINT, Input, LINK, Panel } from "@/components/ui";
import { useT } from "@/i18n/client";
import { errorText } from "@/i18n/msg";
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
  const t = useT("portfolio", "ui");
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
        throw new Error(t("pdfTooLarge", { mb: MAX_PDF_BYTES / 1_000_000 }));
      const doc = await extractPdf(await file.arrayBuffer());
      if (!isLinkedIn(doc)) throw new Error(t("notLinkedIn"));
      setLi({ status: "done", facts: readLinkedIn(doc) });
    } catch (e) {
      setLi({ status: "error", error: t.msg(errorText(e)) });
    }
  };

  const checkSite = async () => {
    setSite({ status: "busy" });
    try {
      setSite({ status: "done", facts: await fetchSite(siteUrl) });
    } catch (e) {
      setSite({ status: "error", error: t.msg(errorText(e)) });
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
      setGh({ status: "error", error: t.msg(errorText(e)) });
    }
  };

  return (
    <div className="space-y-g5">
      <Panel title={t("portfolioSite")}>
        {!PROXY ? (
          <Empty className="max-w-prose">{t("theSiteCheckIs")}</Empty>
        ) : (
          <>
            <form
              className="flex flex-wrap items-end gap-g2"
              onSubmit={(e) => {
                e.preventDefault();
                checkSite();
              }}
            >
              <Field label={t("portfolioUrl")} className="flex-1 basis-56">
                <Input
                  placeholder={t("yoursiteCom")}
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
                {site.status === "busy" ? t("checking") : t("checkSite")}
              </Button>
            </form>
            <p className={`${HINT} mt-g2`}>{t("theSiteAddressGoes")}</p>
            {site.status === "error" && <Alert className="mt-g3">{site.error}</Alert>}
            {site.status === "done" && (
              <div className="mt-g4 animate-enter space-y-g3 border-line border-t pt-g4">
                <ScoreLine
                  label="site"
                  name={t("site")}
                  score={gradeSite(site.facts, resume).score}
                  className="max-w-sm"
                />
                <p className="break-words text-muted text-xs">
                  {site.facts.url} · {site.facts.status} · {site.facts.ms} {t("ms")}{" "}
                  {Math.round(site.facts.bytes / 1000)} {t("kbHtml")}
                </p>
                <FindingList findings={gradeSite(site.facts, resume).findings} />
              </div>
            )}
          </>
        )}
      </Panel>

      <Panel title={t("github")}>
        <form
          className="flex flex-wrap items-end gap-g2"
          onSubmit={(e) => {
            e.preventDefault();
            checkGithub();
          }}
        >
          <Field label={t("githubUsername")} className="flex-1 basis-56">
            <Input
              placeholder={t("usernameOrGithubCom")}
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              value={login}
              onChange={(e) => setLogin(e.target.value)}
            />
          </Field>
          <Field label={t("orgsToIncludeOptional")} className="flex-1 basis-56">
            <Input
              placeholder={t("commaSeparated")}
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
            {gh.status === "busy" ? t("checking") : t("checkGithub")}
          </Button>
        </form>
        <p className={`${HINT} mt-g2`}>{t("callsThePublicGithub")}</p>
        {gh.status === "error" && <Alert className="mt-g3">{gh.error}</Alert>}
        {gh.status === "done" && (
          <div className="mt-g4 animate-enter space-y-g3 border-line border-t pt-g4">
            <ScoreLine
              label="github"
              name={t("github")}
              score={gradeGithub(gh.facts, resume).score}
              className="max-w-sm"
            />
            <p className="text-muted text-xs">
              {gh.facts.user.public_repos} {t("publicRepos")} {ownRepos(gh.facts).length}{" "}
              {t("yoursOrYourOrgs")}
              {gh.facts.orgs.length ? ` (${gh.facts.orgs.join(", ")})` : ""} ·{" "}
              {gh.facts.user.followers} {t("followers")}
            </p>
            <FindingList findings={gradeGithub(gh.facts, resume).findings} />
            <h3 className="pt-g2 text-muted text-xs">{t("topRepos")}</h3>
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
                      {r.readme === false ? t("noReadme") : ""}
                      {r.description ? ` · ${r.description}` : ""}
                    </span>
                  </li>
                ))}
            </ul>
          </div>
        )}
      </Panel>

      <Panel title={t("linkedin")}>
        <div className="flex flex-wrap items-center gap-g2">
          <FileButton
            accept=".pdf,application/pdf"
            onFile={checkLinkedIn}
            busy={li.status === "busy"}
            variant="primary"
          >
            {li.status === "busy" ? t("reading") : t("checkLinkedinPdf")}
          </FileButton>
        </div>
        <p className={`${HINT} mt-g2 max-w-prose`}>{t("linkedinHasNoPublic")}</p>
        {li.status === "error" && <Alert className="mt-g3">{li.error}</Alert>}
        {li.status === "done" && (
          <div className="mt-g4 animate-enter space-y-g3 border-line border-t pt-g4">
            <ScoreLine
              label="linkedin"
              name={t("linkedin")}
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
