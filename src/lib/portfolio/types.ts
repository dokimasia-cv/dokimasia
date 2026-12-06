/**
 * @file src/lib/portfolio/types.ts
 * @desc Shapes for what the proxy Worker returns about a portfolio page and what GitHub
 *       returns about a user and their repos.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

/** Open Graph fields the Worker reads and the page keeps (`og:<key>`). */
export const OG_KEYS = ["title", "description", "image", "url", "type", "site_name"] as const;

/** What the proxy Worker returns about one page. */
export type SiteFacts = {
  url: string;
  status: number;
  ms: number;
  https: boolean;
  redirects: number;
  title: string;
  description: string;
  lang: string;
  viewport: boolean;
  canonical: string;
  og: Record<string, string>;
  h1: string[];
  h2: string[];
  images: number;
  imagesNoAlt: number;
  scripts: number;
  links: string[];
  bytes: number;
  truncated: boolean;
};

export type Repo = {
  name: string;
  owner: { login: string };
  fork: boolean;
  archived: boolean;
  description: string | null;
  homepage: string | null;
  language: string | null;
  stargazers_count: number;
  pushed_at: string;
  html_url: string;
  /** Filled for the top repos only; undefined = not checked. */
  readme?: boolean;
};

export type GithubUser = {
  login: string;
  name: string | null;
  bio: string | null;
  blog: string | null;
  public_repos: number;
  followers: number;
  created_at: string;
};

/** `orgs` lists the organisations whose repos were included. */
export type GithubFacts = { user: GithubUser; repos: Repo[]; orgs: string[] };
