/**
 * @file src/lib/portfolio/fetch.ts
 * @desc Fetches portfolio facts from the proxy Worker and GitHub, and rebuilds the remote
 *       JSON field by field so nothing outside this page is used unchecked.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { MsgError, msg } from "@/i18n/msg";
import { num, obj, str, strs } from "@/lib/utils/coerce";
import { type GithubFacts, type GithubUser, OG_KEYS, type Repo, type SiteFacts } from "./types";
import { safeHref } from "./url";

// Your own Worker (see worker/README.md). Empty means the portfolio site check
// and AI review are off for this copy of the site.
export const PROXY = (process.env.NEXT_PUBLIC_PROXY_URL ?? "").replace(/\/$/, "");

const TIMEOUT_MS = 15_000;
// No cookies or referrer go along, whatever the browser's defaults are.
const BARE: RequestInit = { credentials: "omit", referrerPolicy: "no-referrer" };

/**
 * Rebuild the Worker's page facts field by field with length caps. The Worker and GitHub are both outside this page, so nothing they send is used in a shape we did not check.
 * @param raw - parsed JSON from the Worker
 * @returns checked site facts
 */
export const siteFacts = (raw: unknown): SiteFacts => {
  const o = obj(raw);
  const og = obj(o.og);
  return {
    url: str(o.url, 2000),
    status: num(o.status),
    ms: num(o.ms),
    https: o.https === true,
    redirects: num(o.redirects),
    title: str(o.title, 300),
    description: str(o.description, 500),
    lang: str(o.lang, 35),
    viewport: o.viewport === true,
    canonical: str(o.canonical, 500),
    og: Object.fromEntries(
      OG_KEYS.filter((k) => typeof og[k] === "string").map((k) => [k, str(og[k], 500)]),
    ),
    h1: strs(o.h1, 5, 200),
    h2: strs(o.h2, 20, 200),
    images: num(o.images),
    imagesNoAlt: num(o.imagesNoAlt),
    scripts: num(o.scripts),
    links: strs(o.links, 200, 500),
    bytes: num(o.bytes),
    truncated: o.truncated === true,
  };
};

/**
 * Rebuild a GitHub user object from API JSON, keeping only the fields the grader uses.
 * @param raw - parsed JSON from GitHub
 * @returns the checked user
 */
const githubUser = (raw: unknown): GithubUser => {
  const o = obj(raw);
  return {
    login: str(o.login, 100),
    name: str(o.name, 300) || null,
    bio: str(o.bio, 500) || null,
    blog: str(o.blog, 500) || null,
    public_repos: num(o.public_repos),
    followers: num(o.followers),
    created_at: str(o.created_at, 40),
  };
};

/**
 * Rebuild a repo list from API JSON. Repos without a name or owner are left out, and html_url must be a GitHub link.
 * @param raw - parsed JSON from GitHub
 * @returns up to 100 checked repos
 */
export const githubRepos = (raw: unknown): Repo[] => {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, 100).flatMap((x) => {
    const o = obj(x);
    const name = str(o.name, 100);
    const owner = str(obj(o.owner).login, 100);
    const html = safeHref(o.html_url, ["https:"]);
    if (!name || !owner) return [];
    return [
      {
        name,
        owner: { login: owner },
        fork: o.fork === true,
        archived: o.archived === true,
        description: str(o.description, 300) || null,
        homepage: str(o.homepage, 500) || null,
        language: str(o.language, 50) || null,
        stargazers_count: num(o.stargazers_count),
        pushed_at: str(o.pushed_at, 40),
        html_url:
          html && new URL(html).hostname === "github.com"
            ? html
            : `https://github.com/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`,
      },
    ];
  });
};

/**
 * Ask the proxy Worker to read a portfolio page.
 * @param url - the site address
 * @returns checked facts about the page
 */
export const fetchSite = async (url: string): Promise<SiteFacts> => {
  const res = await fetch(
    `${PROXY}/portfolio?url=${encodeURIComponent(url.trim().slice(0, 2000))}`,
    { ...BARE, signal: AbortSignal.timeout(TIMEOUT_MS) },
  );
  const body = obj(await res.json().catch(() => null));
  if (!res.ok || body.error) {
    const said = str(body.error, 300);
    throw said
      ? new Error(said)
      : new MsgError(msg("portfolio.errors.proxy", { status: res.status }));
  }
  return siteFacts(body);
};

/**
 * Call the GitHub API with no cookies or referrer, turning 404 and rate limits into readable errors.
 * @param path - API path starting with a slash
 * @returns the parsed JSON body
 */
const gh = async (path: string): Promise<unknown> => {
  const res = await fetch(`https://api.github.com${path}`, {
    ...BARE,
    headers: { Accept: "application/vnd.github+json" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (res.status === 404) throw new MsgError(msg("portfolio.errors.noUser"));
  if (res.status === 403 || res.status === 429)
    throw new MsgError(msg("portfolio.errors.rateLimit"));
  if (!res.ok) throw new MsgError(msg("portfolio.errors.status", { status: res.status }));
  return res.json();
};

/**
 * Load a profile, its public org memberships and repos for the user and each org, then check the 6 latest repos for a README. About 9 requests plus one per org.
 * @param login - the GitHub username
 * @param extraOrgs - extra orgs to include, as logins or URLs
 * @returns the user, repos and orgs
 */
export const fetchGithub = async (
  login: string,
  extraOrgs: string[] = [],
): Promise<GithubFacts> => {
  const user = githubUser(await gh(`/users/${encodeURIComponent(login)}`));
  const publicOrgs = await gh(`/users/${encodeURIComponent(login)}/orgs`)
    .then((list) => (Array.isArray(list) ? list.map((o) => str(obj(o).login, 100)) : []))
    .catch(() => [] as string[]);
  const orgs = [...new Set([...publicOrgs, ...extraOrgs.map(githubLogin)].filter(Boolean))].slice(
    0,
    5,
  );
  const lists = await Promise.all([
    gh(`/users/${encodeURIComponent(login)}/repos?per_page=100&sort=pushed`).then(githubRepos),
    ...orgs.map((o) =>
      gh(`/orgs/${encodeURIComponent(o)}/repos?per_page=100&sort=pushed`)
        .then(githubRepos)
        .catch(() => [] as Repo[]),
    ),
  ]);
  const repos = lists.flat();
  const top = repos
    .filter((r) => !r.fork && !r.archived)
    .sort((a, b) => b.pushed_at.localeCompare(a.pushed_at))
    .slice(0, 6);
  await Promise.all(
    top.map(async (r) => {
      const res = await fetch(
        `https://api.github.com/repos/${encodeURIComponent(r.owner.login)}/${encodeURIComponent(r.name)}/readme`,
        { ...BARE, method: "HEAD", signal: AbortSignal.timeout(TIMEOUT_MS) },
      ).catch(() => null);
      if (!res) return;
      if (res.ok || res.status === 404) r.readme = res.ok;
    }),
  );
  return { user, repos, orgs };
};

/**
 * Read a GitHub username from a profile URL, an @handle or a bare name.
 * @param input - what the user entered
 * @returns the username, or an empty string
 */
export const githubLogin = (input?: string): string => {
  if (!input) return "";
  const m = input.match(/github\.com\/([A-Za-z0-9-]+)/i);
  return (m ? m[1] : input.replace(/^@/, "")).trim().slice(0, 100);
};
