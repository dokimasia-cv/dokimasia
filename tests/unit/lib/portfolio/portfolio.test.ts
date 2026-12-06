/**
 * @file tests/unit/lib/portfolio/portfolio.test.ts
 * @desc Portfolio grading: GitHub login parsing, GitHub repos and personal site facts.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { expect, test } from "vitest";
import { githubLogin } from "@/lib/portfolio/fetch";
import { gradeGithub } from "@/lib/portfolio/grade-github";
import { gradeSite } from "@/lib/portfolio/grade-site";
import type { GithubFacts, Repo, SiteFacts } from "@/lib/portfolio/types";
import type { Resume } from "@/lib/resume/types";

const resume: Resume = {
  basics: { name: "Ada Lovelace", email: "ada@ada.dev", url: "https://ada.dev" },
  projects: [{ name: "Engine", url: "https://engine.app" }],
  skills: [{ name: "Languages", keywords: ["TypeScript", "Go", "Rust"] }],
};

/**
 * Build facts for a healthy personal site.
 * @param over - fields merged over the defaults
 * @returns SiteFacts
 */
const site = (over: Partial<SiteFacts> = {}): SiteFacts => ({
  url: "https://ada.dev/",
  status: 200,
  ms: 300,
  https: true,
  redirects: 0,
  title: "Ada Lovelace | Engineer",
  description: "x",
  lang: "en",
  viewport: true,
  canonical: "",
  og: { image: "/o.png" },
  h1: ["Ada Lovelace"],
  h2: [],
  images: 0,
  imagesNoAlt: 0,
  scripts: 2,
  links: ["https://github.com/ada", "mailto:ada@ada.dev", "https://engine.app"],
  bytes: 20000,
  truncated: false,
  ...over,
});

/**
 * List the ids of a score's findings.
 * @param s - a score with findings
 * @returns finding ids
 */
const ids = (s: { findings: { id: string }[] }) => s.findings.map((f) => f.id);

test("a complete site scores well and credits matching email and resume links", () => {
  const s = gradeSite(site(), resume);
  expect(ids(s)).toEqual(
    expect.arrayContaining(["email-domain", "resume-links", "github-link", "contact", "name"]),
  );
  expect(s.score).toBeGreaterThan(85);
});

test("a JS-only shell is flagged and not blamed for missing links", () => {
  const s = gradeSite(site({ h1: [], links: ["#main"], scripts: 30 }), resume);
  expect(ids(s)).toContain("js-only");
  expect(ids(s)).not.toContain("no-contact");
});

test("bare template site loses points", () => {
  const s = gradeSite(
    site({
      https: false,
      title: "Vite + React",
      description: "",
      og: {},
      viewport: false,
      imagesNoAlt: 3,
      images: 3,
    }),
    resume,
  );
  expect(ids(s)).toEqual(
    expect.arrayContaining(["no-https", "generic-title", "no-viewport", "img-alt"]),
  );
  expect(s.score).toBeLessThan(50);
});

/**
 * Build a repo record for a user named ada.
 * @param over - fields merged over the defaults
 * @returns a Repo
 */
const repo = (over: Partial<Repo>): Repo => ({
  name: "r",
  owner: { login: "ada" },
  fork: false,
  archived: false,
  description: "d",
  homepage: null,
  language: "TypeScript",
  stargazers_count: 0,
  pushed_at: "2026-11-20T00:00:00Z",
  html_url: "",
  ...over,
});
/**
 * Build GitHub facts for a user and the given repos.
 * @param repos - the user's repos
 * @returns GithubFacts
 */
const gh = (repos: Repo[]): GithubFacts => ({
  user: {
    login: "ada",
    name: null,
    bio: "builds",
    blog: "ada.dev",
    public_repos: repos.length,
    followers: 0,
    created_at: "",
  },
  repos,
  orgs: [],
});
const NOW = Date.parse("2026-12-01T00:00:00Z");

test("active github with readmes and matching languages", () => {
  const s = gradeGithub(
    gh([
      repo({ name: "a", readme: true, stargazers_count: 12 }),
      repo({ name: "b", readme: false, language: "Go" }),
    ]),
    resume,
    NOW,
  );
  expect(ids(s)).toEqual(
    expect.arrayContaining(["active", "stars", "readmes", "no-readme", "langs", "blog"]),
  );
});

test("forks only and stale accounts", () => {
  expect(ids(gradeGithub(gh([repo({ fork: true })]), resume, NOW))).toEqual(["no-repos"]);
  expect(
    ids(
      gradeGithub(gh([repo({ pushed_at: "2024-01-01T00:00:00Z", language: "Java" })]), resume, NOW),
    ),
  ).toEqual(expect.arrayContaining(["stale", "no-langs"]));
});

test("githubLogin reads urls and handles", () => {
  expect(githubLogin("https://github.com/dvhsh")).toBe("dvhsh");
  expect(githubLogin("@dvhsh")).toBe("dvhsh");
});

test("org repos count and are labelled with their org", () => {
  const s = gradeGithub(
    gh([repo({ name: "site", owner: { login: "acme" }, readme: false })]),
    resume,
    NOW,
  );
  expect(ids(s)).toContain("active");
  expect(s.findings.find((f) => f.id === "no-readme")?.evidence).toBe("acme/site");
});

test("a .github repo without a root README costs nothing", () => {
  const s = gradeGithub(
    gh([repo({ name: ".github", owner: { login: "acme" }, readme: false })]),
    resume,
    NOW,
  );
  expect(ids(s)).not.toContain("no-readme");
});

test("remote JSON is rebuilt, and links that are not GitHub's are replaced", async () => {
  const { githubRepos, siteFacts } = await import("@/lib/portfolio/fetch");
  const { safeHref, webHref } = await import("@/lib/portfolio/url");
  const repos = githubRepos([
    {
      name: "a",
      owner: { login: "ada" },
      html_url: "javascript:alert(1)",
      pushed_at: null,
      stargazers_count: "9",
      description: { x: 1 },
    },
    {
      name: "b",
      owner: { login: "ada" },
      html_url: "https://evil.example/ada/b",
      pushed_at: "2026-01-01T00:00:00Z",
    },
    { owner: { login: "ada" } },
    null,
    "x",
  ]);
  expect(repos.map((r) => r.html_url)).toEqual([
    "https://github.com/ada/a",
    "https://github.com/ada/b",
  ]);
  expect(repos[0]).toMatchObject({
    pushed_at: "",
    stargazers_count: 0,
    description: null,
    fork: false,
  });
  expect(githubRepos({ not: "a list" })).toEqual([]);

  const f = siteFacts({
    url: 5,
    links: ["ok", 5, null, { a: 1 }],
    og: { image: "/o.png", __proto__: "x", evil: "y" },
    h1: "nope",
    https: "yes",
  });
  expect(f).toMatchObject({
    url: "",
    links: ["ok"],
    og: { image: "/o.png" },
    h1: [],
    https: false,
    bytes: 0,
  });

  for (const bad of [
    "javascript:alert(1)",
    "data:text/html,<script>1</script>",
    "vbscript:x",
    " JaVaScRiPt:alert(1)",
    "file:///etc/passwd",
    "blob:https://x/1",
    "",
    5,
    null,
  ])
    expect(safeHref(bad)).toBeUndefined();
  expect(safeHref("https://x.com/a b")).toBe("https://x.com/a%20b");
  expect(safeHref("mailto:a@b.co", ["mailto:"])).toBe("mailto:a@b.co");
  expect(webHref("dvh.sh/work")).toBe("https://dvh.sh/work");
  expect(webHref("javascript:alert(1)")).toBeUndefined();
  expect(webHref("example.com:8080/x")).toBe("https://example.com:8080/x");
});
