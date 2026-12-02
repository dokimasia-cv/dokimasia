import type { GithubFacts, GithubUser, Repo, SiteFacts } from "./types";

// Your own Worker (see worker/README.md). Empty means the portfolio site check
// and AI review are off for this copy of the site.
export const PROXY = (process.env.NEXT_PUBLIC_PROXY_URL ?? "").replace(/\/$/, "");

export async function fetchSite(url: string): Promise<SiteFacts> {
  const res = await fetch(`${PROXY}/portfolio?url=${encodeURIComponent(url)}`);
  const body = await res.json();
  if (!res.ok || body.error) throw new Error(body.error ?? `proxy returned ${res.status}`);
  return body as SiteFacts;
}

async function gh<T>(path: string): Promise<T> {
  const res = await fetch(`https://api.github.com${path}`, { headers: { Accept: "application/vnd.github+json" } });
  if (res.status === 404) throw new Error("GitHub user not found");
  if (res.status === 403 || res.status === 429) throw new Error("GitHub rate limit hit (60 requests an hour per IP). Try again later.");
  if (!res.ok) throw new Error(`GitHub returned ${res.status}`);
  return res.json() as Promise<T>;
}

// Profile, public org memberships, repos for the user and each org, then a
// README check on the 6 latest. About 9 requests plus one per org.
export async function fetchGithub(login: string, extraOrgs: string[] = []): Promise<GithubFacts> {
  const user = await gh<GithubUser>(`/users/${encodeURIComponent(login)}`);
  const publicOrgs = await gh<{ login: string }[]>(`/users/${encodeURIComponent(login)}/orgs`).catch(() => []);
  const orgs = [...new Set([...publicOrgs.map((o) => o.login), ...extraOrgs.map(githubLogin)].filter(Boolean))].slice(0, 5);
  const lists = await Promise.all([
    gh<Repo[]>(`/users/${encodeURIComponent(login)}/repos?per_page=100&sort=pushed`),
    ...orgs.map((o) => gh<Repo[]>(`/orgs/${encodeURIComponent(o)}/repos?per_page=100&sort=pushed`).catch(() => [] as Repo[])),
  ]);
  const repos = lists.flat();
  const top = repos.filter((r) => !r.fork && !r.archived).sort((a, b) => b.pushed_at.localeCompare(a.pushed_at)).slice(0, 6);
  await Promise.all(
    top.map(async (r) => {
      const res = await fetch(`https://api.github.com/repos/${encodeURIComponent(r.owner.login)}/${encodeURIComponent(r.name)}/readme`, { method: "HEAD" });
      if (res.ok || res.status === 404) r.readme = res.ok;
    }),
  );
  return { user, repos, orgs };
}

// "github.com/dvhsh", a profile entry, or a bare username.
export function githubLogin(input?: string): string {
  if (!input) return "";
  const m = input.match(/github\.com\/([A-Za-z0-9-]+)/i);
  return (m ? m[1] : input.replace(/^@/, "")).trim();
}
