/**
 * @file src/lib/portfolio/grade-github.ts
 * @desc Grades a public GitHub profile: recent activity, bio, stars, READMEs, descriptions,
 *       demos and whether resume languages show up in the repos.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { type Msg, msg } from "@/i18n/msg";
import { toScore } from "@/lib/utils/number";
import { finding } from "../grade/rules/types";
import { findSkill } from "../grade/skills";
import type { Finding, Score } from "../grade/types";
import type { Resume } from "../resume/types";
import type { GithubFacts } from "./types";

const DAY = 86_400_000;

/**
 * Name a repo the way it is shown: the bare name for the user's own, owner/name for org repos.
 * @param r - the repo
 * @param login - the user's login
 * @returns the display name
 */
export const label = (r: { name: string; owner: { login: string } }, login?: string) => {
  return login && r.owner.login.toLowerCase() === login.toLowerCase()
    ? r.name
    : `${r.owner.login}/${r.name}`;
};

/**
 * Pick the repos worth showing: not forks, not archived, most recently pushed first.
 * @param facts - the fetched GitHub facts
 * @returns the filtered repos
 */
export const ownRepos = (facts: GithubFacts) => {
  return facts.repos
    .filter((r) => !r.fork && !r.archived)
    .sort((a, b) => b.pushed_at.localeCompare(a.pushed_at));
};

/**
 * Grade a public GitHub profile against the resume. The base score is 40.
 * @param facts - the fetched GitHub facts
 * @param resume - the resume to compare against
 * @param now - current time in ms, for tests
 * @returns the score and findings
 */
export const gradeGithub = (facts: GithubFacts, resume: Resume, now = Date.now()): Score => {
  const out: Finding[] = [];
  const add = (id: string, delta: number, text: Msg | string, ev?: Msg | string) =>
    out.push(finding(id, delta, text, ev));
  const { user } = facts;
  const own = ownRepos(facts);

  if (!own.length) {
    add(
      "no-repos",
      -15,
      facts.repos.length
        ? "Only forks or archived repos. Nothing public that is yours or your orgs'."
        : "No public repos.",
    );
    return { score: toScore(40 + out.reduce((s, x) => s + x.delta, 0)), findings: out };
  }

  const lastPush = Math.max(...own.map((r) => Date.parse(r.pushed_at)));
  const days = Math.round((now - lastPush) / DAY);
  if (days <= 90)
    add(
      "active",
      10,
      msg("portfolio.github.active"),
      msg("portfolio.github.activeEvidence", { days: days }),
    );
  else if (days > 365)
    add(
      "stale",
      -10,
      msg("portfolio.github.stale"),
      msg("portfolio.github.staleEvidence", { days: days }),
    );

  if (user.bio) add("bio", 3, msg("portfolio.github.bio"));
  else add("no-bio", -2, msg("portfolio.github.noBio"));
  const site = resume.basics.url
    ?.replace(/^https?:\/\/(www\.)?/, "")
    .replace(/\/$/, "")
    .toLowerCase();
  if (site && user.blog?.toLowerCase().includes(site)) add("blog", 3, msg("portfolio.github.blog"));

  const stars = own.reduce((s, r) => s + r.stargazers_count, 0);
  if (stars >= 100) add("stars", 10, msg("portfolio.github.stars"), `${stars}`);
  else if (stars >= 10) add("stars", 5, msg("portfolio.github.stars2"), `${stars}`);

  const top = own.slice(0, 6);
  // A .github repo holds org files and a profile/README.md, never a root README.
  const checked = top.filter((r) => r.readme !== undefined && r.name !== ".github");
  const withReadme = checked.filter((r) => r.readme);
  if (checked.length) {
    add(
      "readmes",
      withReadme.length * 2,
      msg("portfolio.github.readmes"),
      msg("portfolio.github.readmesEvidence", {
        n: withReadme.length,
        total: checked.length,
      }),
    );
    const missing = checked.filter((r) => !r.readme).map((r) => label(r, user.login));
    if (missing.length)
      add("no-readme", -missing.length * 2, msg("portfolio.github.noReadme"), missing.join(", "));
  }
  const described = top.filter((r) => r.description?.trim());
  add(
    "descriptions",
    described.length,
    msg("portfolio.github.descriptions"),
    msg("portfolio.github.descriptionsEvidence", { n: described.length, total: top.length }),
  );
  const live = own.filter((r) => r.homepage?.trim());
  if (live.length)
    add(
      "homepages",
      Math.min(live.length, 3) * 2,
      msg("portfolio.github.homepages"),
      live
        .slice(0, 3)
        .map((r) => label(r, user.login))
        .join(", "),
    );

  // Languages the resume claims versus what the repos are written in.
  const repoLangs = new Set(own.map((r) => r.language?.toLowerCase()).filter(Boolean) as string[]);
  const claimed = (resume.skills ?? [])
    .flatMap((s) => s.keywords ?? [])
    .filter((k) => findSkill(k)?.domain === "lang");
  const shown = claimed.filter((k) => repoLangs.has((findSkill(k)?.name ?? k).toLowerCase()));
  if (shown.length) add("langs", 5, msg("portfolio.github.langs"), shown.join(", "));
  const unseen = claimed.filter((k) => !shown.includes(k));
  if (claimed.length >= 3 && unseen.length === claimed.length)
    add("no-langs", -5, msg("portfolio.github.noLangs"), unseen.join(", "));

  return { score: toScore(40 + out.reduce((s, x) => s + x.delta, 0)), findings: out };
};
