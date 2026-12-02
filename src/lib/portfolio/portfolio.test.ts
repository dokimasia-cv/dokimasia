import { expect, test } from "bun:test";
import type { Resume } from "../resume/types";
import { githubLogin } from "./fetch";
import { gradeGithub } from "./grade-github";
import { gradeSite } from "./grade-site";
import type { GithubFacts, Repo, SiteFacts } from "./types";

const resume: Resume = {
  basics: { name: "Ada Lovelace", email: "ada@ada.dev", url: "https://ada.dev" },
  projects: [{ name: "Engine", url: "https://engine.app" }],
  skills: [{ name: "Languages", keywords: ["TypeScript", "Go", "Rust"] }],
};

const site = (over: Partial<SiteFacts> = {}): SiteFacts => ({
  url: "https://ada.dev/", status: 200, ms: 300, https: true, redirects: 0, title: "Ada Lovelace | Engineer", description: "x", lang: "en",
  viewport: true, canonical: "", og: { image: "/o.png" }, h1: ["Ada Lovelace"], h2: [], images: 0, imagesNoAlt: 0, scripts: 2,
  links: ["https://github.com/ada", "mailto:ada@ada.dev", "https://engine.app"], bytes: 20000, truncated: false, ...over,
});

const ids = (s: { findings: { id: string }[] }) => s.findings.map((f) => f.id);

test("a complete site scores well and credits matching email and resume links", () => {
  const s = gradeSite(site(), resume);
  expect(ids(s)).toEqual(expect.arrayContaining(["email-domain", "resume-links", "github-link", "contact", "name"]));
  expect(s.score).toBeGreaterThan(85);
});

test("a JS-only shell is flagged and not blamed for missing links", () => {
  const s = gradeSite(site({ h1: [], links: ["#main"], scripts: 30 }), resume);
  expect(ids(s)).toContain("js-only");
  expect(ids(s)).not.toContain("no-contact");
});

test("bare template site loses points", () => {
  const s = gradeSite(site({ https: false, title: "Vite + React", description: "", og: {}, viewport: false, imagesNoAlt: 3, images: 3 }), resume);
  expect(ids(s)).toEqual(expect.arrayContaining(["no-https", "generic-title", "no-viewport", "img-alt"]));
  expect(s.score).toBeLessThan(50);
});

const repo = (over: Partial<Repo>): Repo => ({
  name: "r", owner: { login: "ada" }, fork: false, archived: false, description: "d", homepage: null, language: "TypeScript", stargazers_count: 0,
  pushed_at: "2026-11-20T00:00:00Z", html_url: "", ...over,
});
const gh = (repos: Repo[]): GithubFacts => ({ user: { login: "ada", name: null, bio: "builds", blog: "ada.dev", public_repos: repos.length, followers: 0, created_at: "" }, repos, orgs: [] });
const NOW = Date.parse("2026-12-01T00:00:00Z");

test("active github with readmes and matching languages", () => {
  const s = gradeGithub(gh([repo({ name: "a", readme: true, stargazers_count: 12 }), repo({ name: "b", readme: false, language: "Go" })]), resume, NOW);
  expect(ids(s)).toEqual(expect.arrayContaining(["active", "stars", "readmes", "no-readme", "langs", "blog"]));
});

test("forks only and stale accounts", () => {
  expect(ids(gradeGithub(gh([repo({ fork: true })]), resume, NOW))).toEqual(["no-repos"]);
  expect(ids(gradeGithub(gh([repo({ pushed_at: "2024-01-01T00:00:00Z", language: "Java" })]), resume, NOW))).toEqual(expect.arrayContaining(["stale", "no-langs"]));
});

test("githubLogin reads urls and handles", () => {
  expect(githubLogin("https://github.com/dvhsh")).toBe("dvhsh");
  expect(githubLogin("@dvhsh")).toBe("dvhsh");
});

test("org repos count and are labelled with their org", () => {
  const s = gradeGithub(gh([repo({ name: "site", owner: { login: "acme" }, readme: false })]), resume, NOW);
  expect(ids(s)).toContain("active");
  expect(s.findings.find((f) => f.id === "no-readme")?.evidence).toBe("acme/site");
});
