/**
 * @file src/lib/portfolio/grade-github.ts
 * @desc Grades a public GitHub profile: recent activity, bio, stars, READMEs, descriptions,
 *       demos and whether resume languages show up in the repos.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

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
  const add = (id: string, delta: number, msg: string, ev?: string) =>
    out.push(finding(id, delta, msg, ev));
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
      "Pushed to your or your orgs' repos in the last 90 days.",
      `${days} days ago`,
    );
  else if (days > 365)
    add("stale", -10, "No pushes to your or your orgs' repos in over a year.", `${days} days ago`);

  if (user.bio) add("bio", 3, "Profile has a bio.");
  else add("no-bio", -2, "No profile bio. One line on what you build.");
  const site = resume.basics.url
    ?.replace(/^https?:\/\/(www\.)?/, "")
    .replace(/\/$/, "")
    .toLowerCase();
  if (site && user.blog && user.blog.toLowerCase().includes(site))
    add("blog", 3, "Profile links to the site on your resume.");

  const stars = own.reduce((s, r) => s + r.stargazers_count, 0);
  if (stars >= 100) add("stars", 10, "Your repos have 100+ stars.", `${stars}`);
  else if (stars >= 10) add("stars", 5, "Your repos have 10+ stars.", `${stars}`);

  const top = own.slice(0, 6);
  // A .github repo holds org files and a profile/README.md, never a root README.
  const checked = top.filter((r) => r.readme !== undefined && r.name !== ".github");
  const withReadme = checked.filter((r) => r.readme);
  if (checked.length) {
    add(
      "readmes",
      withReadme.length * 2,
      "Recent repos with a README.",
      `${withReadme.length} of ${checked.length}`,
    );
    const missing = checked.filter((r) => !r.readme).map((r) => label(r, user.login));
    if (missing.length)
      add(
        "no-readme",
        -missing.length * 2,
        "Recent repos with no README. A visitor cannot tell what they do.",
        missing.join(", "),
      );
  }
  const described = top.filter((r) => r.description?.trim());
  add(
    "descriptions",
    described.length,
    "Recent repos with a description.",
    `${described.length} of ${top.length}`,
  );
  const live = own.filter((r) => r.homepage?.trim());
  if (live.length)
    add(
      "homepages",
      Math.min(live.length, 3) * 2,
      "Repos link to a live demo.",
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
  if (shown.length)
    add("langs", 5, "Languages on your resume show up in your repos.", shown.join(", "));
  const unseen = claimed.filter((k) => !shown.includes(k));
  if (claimed.length >= 3 && unseen.length === claimed.length)
    add(
      "no-langs",
      -5,
      "None of the languages on your resume appear in your public repos.",
      unseen.join(", "),
    );

  return { score: toScore(40 + out.reduce((s, x) => s + x.delta, 0)), findings: out };
};
