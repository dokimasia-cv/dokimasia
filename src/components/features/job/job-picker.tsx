/**
 * @file src/components/features/job/job-picker.tsx
 * @desc Choose a job to grade against: a listing from the bundled data, a pasted description or a
 *       typed one, plus company details.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import { useEffect, useState } from "react";
import {
  Badge,
  Button,
  Empty,
  ERROR,
  Field,
  FileButton,
  HINT,
  Input,
  LINK,
  Loading,
  Textarea,
} from "@/components/ui";
import { BASE_PATH } from "@/const/site";
import { useT } from "@/i18n/client";
import { errorText, MsgError, msg } from "@/i18n/msg";
import { CERT } from "@/lib/certs";
import { buildContext } from "@/lib/grade/context";
import type { GradeOptions } from "@/lib/grade/types";
import { bestFits } from "@/lib/jobs/best-fits";
import { type Company, findCompany } from "@/lib/jobs/company";
import { extractRequirements } from "@/lib/jobs/extract";
import { MAX_JOB_BYTES, parseJobFile, toJobFile } from "@/lib/jobs/job-file";
import { experienceYears, matchScore, skillCredit } from "@/lib/jobs/match";
import type { JobListing, JobTarget } from "@/lib/jobs/types";
import { safeHref } from "@/lib/portfolio/url";
import { download } from "@/lib/render/download";
import type { Resume } from "@/lib/resume/types";
import { cx } from "@/lib/utils/cx";
import { FitBreakdown, SkillChip, type SkillState } from "./job-fit";

type Target = NonNullable<NonNullable<Resume["meta"]>["dokimasia"]>["job"];

// Labels are under "picker.modes" in jobs.json.
const MODES = [{ id: "pick" }, { id: "paste" }, { id: "file" }] as const;

let cached: Promise<JobListing[]> | null = null;
/**
 * Fetch the bundled job listings once and keep the result.
 * @returns a promise of the listings, empty if the fetch fails
 */
const loadListings = (): Promise<JobListing[]> => {
  cached ??= fetch(`${BASE_PATH}/data/listings.json`)
    .then((r) => (r.ok ? r.json() : []))
    .then((l) => (Array.isArray(l) ? l : []));
  return cached;
};

let companiesCached: Promise<Company[]> | null = null;
/**
 * Fetch the bundled company facts once and keep the result.
 * @returns a promise of the companies, empty if the fetch fails
 */
const loadCompanies = (): Promise<Company[]> => {
  companiesCached ??= fetch(`${BASE_PATH}/data/companies.json`)
    .then((r) => (r.ok ? r.json() : []))
    .then((l) => (Array.isArray(l) ? l : []))
    .catch(() => []);
  return companiesCached;
};

/**
 * Copy the company facts matching uses into the saved job, so grading needs no lookup.
 * @param job - the job target
 * @param companies - the known companies
 * @returns the job with its company facts filled in
 */
const withCompany = (job: JobTarget, companies: Company[]): JobTarget => {
  const c = findCompany(companies, job.company);
  if (!c) return job;
  return {
    ...job,
    stack: c.technologies.slice(0, 10).map((t) => t.name),
    employees: c.employees,
    employeesAsOf: c.employeesAsOf,
  };
};

/**
 * Renders what is known about a company and how the resume's skills line up with it.
 * @param props - the company and a function giving each skill's state
 */
const CompanyCard = ({
  company,
  state,
}: {
  company: Company;
  state: (skill: string) => SkillState;
}) => {
  const tx = useT("jobs", "picker");
  const facts = [
    company.industry,
    company.employees &&
      tx("people", { n: company.employees }) +
        (company.employeesAsOf ? tx("asOf", { year: company.employeesAsOf }) : ""),
    company.headquarters?.city && tx("based", { city: company.headquarters.city }),
    company.founded && tx("founded", { year: company.founded }),
    company.stage === "public" && "S&P 500",
  ].filter(Boolean);
  return (
    <div className="border-line border-t pt-g4">
      <p className="text-muted text-xs">{tx("company")}</p>
      <p className="mt-g1">
        {safeHref(company.url) ? (
          <a
            className={LINK}
            href={safeHref(company.url)}
            target="_blank"
            rel="noopener noreferrer"
          >
            {company.name} ↗
          </a>
        ) : (
          company.name
        )}
      </p>
      {facts.length > 0 && <p className="mt-g1 text-muted">{facts.join(" · ")}</p>}
      {company.technologies.length > 0 ? (
        <>
          <p className="mt-g4 text-muted text-xs">
            {tx("whatTheyBuildWith", { stackPosts: company.meta.stackPosts })}
          </p>
          <table className="mt-g2 w-full text-sm">
            <tbody>
              {company.technologies.slice(0, 10).map((t) => {
                const s = state(t.name);
                return (
                  <tr key={t.name} className="border-line border-b last:border-b-0">
                    <td className="py-g1 pr-g3">{t.name}</td>
                    <td className="w-full py-g1 pr-g3" aria-hidden="true">
                      <span className="block h-1.5 bg-line">
                        <span
                          className="block h-full bg-muted"
                          style={{
                            width: `${(t.posts / (company.meta.stackPosts || t.posts)) * 100}%`,
                          }}
                        />
                      </span>
                    </td>
                    <td className="whitespace-nowrap py-g1 pr-g3 text-muted text-xs tabular-nums">
                      {tx("inPostsOfStackposts", {
                        posts: t.posts,
                        stackPosts: company.meta.stackPosts,
                      })}
                    </td>
                    <td
                      className={cx(
                        "whitespace-nowrap py-g1 text-xs",
                        s === "have" ? "text-good" : s === "partly" ? "text-warn" : "text-muted",
                      )}
                    >
                      {s === "have"
                        ? tx("inYourExperience")
                        : s === "partly"
                          ? tx("onlyInSkillsList")
                          : tx("notOnYourResume")}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </>
      ) : (
        <p className={cx(HINT, "mt-g3")}>{tx("noPublicJobBoard")}</p>
      )}
      <p className={cx(HINT, "mt-g3")}>
        {tx("from")}{" "}
        <a
          className={LINK}
          href="https://www.wikidata.org"
          target="_blank"
          rel="noopener noreferrer"
        >
          {tx("wikidata")}
        </a>{" "}
        {tx("andTheCompanyApos")} {company.meta.fetchedAt}
        {tx("figuresCanBeOut")}
      </p>
    </div>
  );
};

type Props = {
  value?: Target;
  onChange: (job: Target | undefined) => void;
  /** The open resume and how it is graded, to rank the listings by fit. */
  resume: Resume;
  opts: Omit<GradeOptions, "job">;
};

/**
 * Renders the job picker: choose a listing, or enter a company, title and description by hand, and
 * see how the resume fits. A clear button drops the job.
 * @param props - the chosen job, change handler, the resume and the grading options
 */
export const JobPicker = ({ value, onChange, resume, opts }: Props) => {
  const tx = useT("jobs", "picker");
  const [listings, setListings] = useState<JobListing[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState<(typeof MODES)[number]["id"]>("pick");
  const [companies, setCompanies] = useState<Company[]>([]);
  const [fileError, setFileError] = useState("");
  const [pasteCompany, setPasteCompany] = useState("");
  const [pasteTitle, setPasteTitle] = useState("");
  const [pasteText, setPasteText] = useState("");

  useEffect(() => {
    loadListings()
      .then((all) => {
        setListings(all);
        setStatus("ready");
      })
      .catch(() => setStatus("failed"));
    loadCompanies().then(setCompanies);
  }, []);

  // Waits for the company data (cached after the first load), so a quick pick still gets the stack.
  const choose = async (job: JobTarget) => onChange(withCompany(job, await loadCompanies()));
  const onJobFile = async (file: File | undefined) => {
    if (!file) return;
    setFileError("");
    try {
      if (file.size > MAX_JOB_BYTES) throw new MsgError(msg("jobs.file.tooLarge"));
      choose(parseJobFile(await file.text()));
    } catch (e) {
      setFileError(tx.msg(e instanceof Error ? errorText(e) : msg("jobs.file.unreadable")));
    }
  };
  const company = value ? findCompany(companies, value.company) : undefined;
  const mine = experienceYears(resume, new Date().getFullYear());
  const ctx = value ? buildContext(resume, opts) : undefined;
  const fit = ctx && value ? matchScore(ctx, value) : undefined;
  // Same credit the match score gives, so the marks and the score agree (Bun counts toward Node.js).
  const credit = (k: string) => (ctx ? skillCredit(ctx, k) : { credit: 0, inBody: false });
  const state = (k: string): SkillState => {
    const c = credit(k);
    return c.inBody ? "have" : c.credit > 0 ? "partly" : "missing";
  };
  const viaOf = (k: string) => credit(k).via;

  const q = query.trim().toLowerCase();
  const shown = q
    ? listings
        .filter((l) => `${l.company} ${l.title} ${l.location ?? ""}`.toLowerCase().includes(q))
        .slice(0, 60)
    : [];
  // Ranked only when no search is typed and no job is set: the list a person sees first.
  const fits = !q && !value && listings.length ? bestFits(resume, opts, listings) : [];
  const pick = (l: JobListing) =>
    choose({
      id: l.id,
      title: l.title,
      company: l.company,
      url: l.url,
      location: l.location,
      remote: l.remote,
      req: l.req,
    });

  if (value) {
    return (
      <div className="space-y-g4">
        <div>
          <p className="font-semibold text-base">{value.title}</p>
          <p className="text-muted">
            {value.company ?? tx("pastedDescription")}
            {safeHref(value.url) && (
              <>
                {" · "}
                <a
                  className={LINK}
                  href={safeHref(value.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {tx("listing")}
                </a>
              </>
            )}
          </p>
        </div>
        {fit?.findings.some((f) => f.max) && (
          <div className="border-line border-t pt-g4">
            <FitBreakdown score={fit.score} findings={fit.findings} />
          </div>
        )}
        <dl className="space-y-g3 border-line border-t pt-g4">
          <div>
            <dt className="text-muted text-xs">{tx("required")}</dt>
            <dd className="mt-g2 flex flex-wrap gap-g2">
              {value.req.required.length ? (
                value.req.required.map((k) => (
                  <SkillChip key={k} name={k} state={state(k)} via={viaOf(k)} />
                ))
              ) : (
                <span className="text-muted">{tx("noneNamed")}</span>
              )}
            </dd>
          </div>
          {value.req.certs && (
            <div>
              <dt className="text-muted text-xs">{tx("certifications")}</dt>
              <dd className="mt-g1 flex flex-wrap gap-g2">
                {value.req.certs.required.map((id) => (
                  <Badge key={id} className="text-fg">
                    {CERT.get(id)?.name ?? id}
                  </Badge>
                ))}
                {value.req.certs.preferred.map((id) => (
                  <Badge key={id}>
                    {CERT.get(id)?.name ?? id} {tx("niceToHave")}
                  </Badge>
                ))}
              </dd>
            </div>
          )}
          {value.req.preferred.length > 0 && (
            <div>
              <dt className="text-muted text-xs">{tx("niceToHave2")}</dt>
              <dd className="mt-g2 flex flex-wrap gap-g2">
                {value.req.preferred.map((k) => (
                  <SkillChip key={k} name={k} state={state(k)} via={viaOf(k)} />
                ))}
              </dd>
            </div>
          )}
          {(value.req.years || value.req.seniority) && (
            <div>
              <dt className="text-muted text-xs">{tx("level")}</dt>
              <dd className="mt-g1">
                {[value.req.years && tx("yearsAsked", { n: value.req.years }), value.req.seniority]
                  .filter(Boolean)
                  .join(" · ")}
                <span
                  className={cx(
                    "block text-xs",
                    value.req.years && mine < value.req.years ? "text-bad" : "text-muted",
                  )}
                >
                  {tx("yourResumeShowsAbout")} {mine} {mine === 1 ? tx("year") : tx("years")}
                  {tx("countedFromYourFirst")}
                </span>
              </dd>
            </div>
          )}
        </dl>
        {company && <CompanyCard company={company} state={state} />}
        <p className={HINT}>{tx("theMatchScoreAnd")}</p>
        <div className="flex flex-wrap gap-g2">
          <Button onClick={() => onChange(undefined)}>{tx("clearJob")}</Button>
          <Button
            onClick={() =>
              download(
                new Blob([JSON.stringify(toJobFile(value), null, 2)], { type: "application/json" }),
                `${value.title.replace(/[^\w-]+/g, "-").toLowerCase()}.job.json`,
              )
            }
          >
            {tx("downloadJobFile")}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-g4">
      <p className={HINT}>{tx("pickOneOfYour")}</p>
      <fieldset aria-label={tx("howToChooseA")} className="flex min-w-0 flex-wrap gap-g2">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            aria-pressed={mode === m.id}
            className={cx(
              "min-h-10 cursor-pointer border px-g3 sm:min-h-8",
              mode === m.id
                ? "border-fg bg-fg text-bg"
                : "border-line text-muted hover:border-fg hover:text-fg",
            )}
            onClick={() => setMode(m.id)}
          >
            {tx(`modes.${m.id}`)}
          </button>
        ))}
      </fieldset>
      {mode === "pick" ? (
        <>
          <Field
            label={
              status === "ready" ? tx("searchCount", { n: listings.length }) : tx("searchListings")
            }
          >
            <Input
              type="search"
              placeholder={tx("orSearchCompanyTitle")}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </Field>
          {status === "loading" && <Loading>{tx("loadingListings")}</Loading>}
          {status === "failed" && <Empty>{tx("couldNotLoadThe")}</Empty>}
          {status === "ready" && q && shown.length === 0 && (
            <Empty>{tx("noListingsMatchQuot", { query: query })}</Empty>
          )}
          {fits.length > 0 && (
            <div>
              <p className="text-muted text-xs">
                {tx("bestFitsForThis", { listings: listings.length })}
              </p>
              <ul className="mt-g2 divide-y divide-line border border-line">
                {fits.map(({ listing: l, score, gaps }) => (
                  <li key={l.id}>
                    <button
                      type="button"
                      className="grid min-h-10 w-full cursor-pointer grid-cols-[4ch_minmax(0,1fr)] gap-x-g3 px-g3 py-g2 text-left hover:bg-surface focus-visible:-outline-offset-2"
                      onClick={() => pick(l)}
                    >
                      <span className="text-right tabular-nums">{score}</span>
                      <span className="min-w-0">
                        <span className="block">{l.title}</span>
                        <span className="block text-muted text-xs">
                          {l.company}
                          {l.location ? ` · ${l.location}` : ""}
                          {l.req.years ? tx("yearsMine", { n: l.req.years, mine }) : ""}
                        </span>
                        {gaps.length > 0 && (
                          <span className="mt-g1 block text-xs">
                            {gaps.map((g) => tx.msg(g)).join(" · ")}
                          </span>
                        )}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {shown.length > 0 && (
            <ul className="max-h-96 divide-y divide-line overflow-y-auto border border-line">
              {shown.map((l) => (
                <li key={l.id}>
                  <button
                    type="button"
                    className="block min-h-10 w-full cursor-pointer px-g3 py-g2 text-left hover:bg-surface focus-visible:-outline-offset-2"
                    onClick={() => pick(l)}
                  >
                    <span className="block">{l.title}</span>
                    <span className="block text-muted text-xs">
                      {l.company}
                      {l.location ? ` · ${l.location}` : ""}
                      {l.req.years ? tx("yearsMine", { n: l.req.years, mine }) : ""}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {listings[0]?.fetchedAt && (
            <p className={HINT}>
              {tx("snapshotFromPublicJob", { fetchedAt: listings[0].fetchedAt })}
            </p>
          )}
        </>
      ) : mode === "file" ? (
        <>
          <p className={HINT}>
            {tx("aJobInThe")}{" "}
            <a
              className={LINK}
              href="https://github.com/jsonresume/jsonresume.org/blob/master/packages/schema/job-schema.json"
              target="_blank"
              rel="noopener noreferrer"
            >
              {tx("jsonResumeJobSchema")}
            </a>
            {tx("itIsReadIn")}
          </p>
          <FileButton accept=".json,application/json" onFile={onJobFile}>
            {tx("chooseAJobFile")}
          </FileButton>
          {fileError && (
            <p role="alert" className={ERROR}>
              {fileError}
            </p>
          )}
        </>
      ) : (
        <>
          <Field label={tx("companyOptional")}>
            <Input value={pasteCompany} onChange={(e) => setPasteCompany(e.target.value)} />
          </Field>
          <Field label={tx("jobTitle")}>
            <Input value={pasteTitle} onChange={(e) => setPasteTitle(e.target.value)} />
          </Field>
          <Field label={tx("jobDescription")}>
            <Textarea
              rows={10}
              placeholder={tx("pasteTheFullJob")}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
            />
          </Field>
          <Button
            variant="primary"
            disabled={!pasteText.trim()}
            onClick={() =>
              choose({
                title: pasteTitle || tx("pasted"),
                company: pasteCompany.trim() || undefined,
                req: extractRequirements(pasteTitle, pasteText),
              })
            }
          >
            {tx("useThisJob")}
          </Button>
        </>
      )}
    </div>
  );
};
