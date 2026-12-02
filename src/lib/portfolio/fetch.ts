import type { GithubFacts, GithubUser, Repo, SiteFacts } from "./types";

export const PROXY = process.env.NEXT_PUBLIC_PROXY_URL ?? "https://YOUR-WORKER.workers.dev";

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

// About 8 requests: profile, repos, and a README check on the 6 latest own repos.
export async function fetchGithub(login: string): Promise<GithubFacts> {
  const user = await gh<GithubUser>(`/users/${encodeURIComponent(login)}`);
  const repos = await gh<Repo[]>(`/users/${encodeURIComponent(login)}/repos?per_page=100&sort=pushed`);
  const top = repos.filter((r) => !r.fork && !r.archived).slice(0, 6);
  await Promise.all(
    top.map(async (r) => {
      const res = await fetch(`https://api.github.com/repos/${encodeURIComponent(login)}/${encodeURIComponent(r.name)}/readme`, { method: "HEAD" });
      if (res.ok || res.status === 404) r.readme = res.ok;
    }),
  );
  return { user, repos };
}

// "github.com/dvhsh", a profile entry, or a bare username.
export function githubLogin(input?: string): string {
  if (!input) return "";
  const m = input.match(/github\.com\/([A-Za-z0-9-]+)/i);
  return (m ? m[1] : input.replace(/^@/, "")).trim();
}
