import type { GithubFacts, GithubUser, Repo, SiteFacts } from "./types";
import { safeHref } from "./url";

// Your own Worker (see worker/README.md). Empty means the portfolio site check
// and AI review are off for this copy of the site.
export const PROXY = (process.env.NEXT_PUBLIC_PROXY_URL ?? "").replace(/\/$/, "");

const TIMEOUT_MS = 15_000;
// No cookies or referrer go along, whatever the browser's defaults are.
const BARE: RequestInit = { credentials: "omit", referrerPolicy: "no-referrer" };

const str = (v: unknown, max = 300) => (typeof v === "string" ? v.slice(0, max) : "");
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
const strs = (v: unknown, n: number, max = 500) =>
  Array.isArray(v)
    ? v
        .filter((x): x is string => typeof x === "string")
        .slice(0, n)
        .map((x) => x.slice(0, max))
    : [];
const obj = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};

// Remote JSON is rebuilt field by field: the Worker and GitHub are both
// outside this page, so nothing they send is used in a shape we did not check.
export function siteFacts(raw: unknown): SiteFacts {
  const o = obj(raw);
  const og = obj(o.og);
  return {
    url: str(o.url, 2000),
    status: num(o.status),
    ms: num(o.ms),
    https: o.https === true,
    redirects: num(o.redirects),
    title: str(o.title),
    description: str(o.description, 500),
    lang: str(o.lang, 35),
    viewport: o.viewport === true,
    canonical: str(o.canonical, 500),
    og: Object.fromEntries(
      ["title", "description", "image", "url", "type", "site_name"]
        .filter((k) => typeof og[k] === "string")
        .map((k) => [k, str(og[k], 500)]),
    ),
    h1: strs(o.h1, 5, 200),
    h2: strs(o.h2, 20, 200),
    images: num(o.images),
    imagesNoAlt: num(o.imagesNoAlt),
    scripts: num(o.scripts),
    links: strs(o.links, 200),
    bytes: num(o.bytes),
    truncated: o.truncated === true,
  };
}

export function githubUser(raw: unknown): GithubUser {
  const o = obj(raw);
  return {
    login: str(o.login, 100),
    name: str(o.name) || null,
    bio: str(o.bio, 500) || null,
    blog: str(o.blog, 500) || null,
    public_repos: num(o.public_repos),
    followers: num(o.followers),
    created_at: str(o.created_at, 40),
  };
}

// Repos without a name or owner are left out; html_url must be a GitHub link.
export function githubRepos(raw: unknown): Repo[] {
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
        description: str(o.description) || null,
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
}

export async function fetchSite(url: string): Promise<SiteFacts> {
  const res = await fetch(
    `${PROXY}/portfolio?url=${encodeURIComponent(url.trim().slice(0, 2000))}`,
    { ...BARE, signal: AbortSignal.timeout(TIMEOUT_MS) },
  );
  const body = obj(await res.json().catch(() => null));
  if (!res.ok || body.error) throw new Error(str(body.error) || `proxy returned ${res.status}`);
  return siteFacts(body);
}

async function gh(path: string): Promise<unknown> {
  const res = await fetch(`https://api.github.com${path}`, {
    ...BARE,
    headers: { Accept: "application/vnd.github+json" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (res.status === 404) throw new Error("GitHub user not found");
  if (res.status === 403 || res.status === 429)
    throw new Error("GitHub rate limit hit (60 requests an hour per IP). Try again later.");
  if (!res.ok) throw new Error(`GitHub returned ${res.status}`);
  return res.json();
}

// Profile, public org memberships, repos for the user and each org, then a
// README check on the 6 latest. About 9 requests plus one per org.
export async function fetchGithub(login: string, extraOrgs: string[] = []): Promise<GithubFacts> {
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
}

// "github.com/dvhsh", a profile entry, or a bare username.
export function githubLogin(input?: string): string {
  if (!input) return "";
  const m = input.match(/github\.com\/([A-Za-z0-9-]+)/i);
  return (m ? m[1] : input.replace(/^@/, "")).trim().slice(0, 100);
}
