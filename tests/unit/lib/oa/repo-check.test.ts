/**
 * @file tests/unit/lib/oa/repo-check.test.ts
 * @desc Take-home repo checks: URL parsing, README facts, missing lockfiles, secret files and commit history.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { describe, expect, test } from "vitest";
import { english } from "@/i18n/english";
import {
  checkRepo,
  missingLocks,
  parseRepoUrl,
  type RepoFacts,
  readmeFacts,
  secretFiles,
  testFiles,
} from "@/lib/oa/repo-check";

/**
 * Build repo facts for a small plain repo.
 * @param over - fields merged over the defaults
 * @returns RepoFacts
 */
const facts = (over: Partial<RepoFacts> = {}): RepoFacts => ({
  repo: {
    full_name: "a/b",
    homepage: null,
    license: null,
    default_branch: "main",
    description: "x",
  },
  readme: null,
  paths: [],
  truncated: false,
  commits: [],
  ...over,
});
/**
 * Check a repo and list the ids of its findings.
 * @param f - repo facts
 * @returns finding ids
 */
const ids = (f: RepoFacts) => checkRepo(f).findings.map((x) => x.id);
/**
 * Build a commit list, newest first, spaced evenly in time.
 * @param n - how many commits
 * @param hoursApart - gap between commits in hours
 * @returns commits with a message and an ISO date
 */
const commits = (n: number, hoursApart = 2) =>
  Array.from({ length: n }, (_, i) => ({
    message: `Add part ${n - i}`,
    date: new Date(Date.UTC(2026, 0, 10) - i * hoursApart * 3_600_000).toISOString(),
  }));

describe("parseRepoUrl", () => {
  test("accepts the usual shapes", () => {
    const want = { owner: "octo-cat", repo: "take.home_1" };
    expect(parseRepoUrl("https://github.com/octo-cat/take.home_1")).toEqual(want);
    expect(parseRepoUrl("github.com/octo-cat/take.home_1.git")).toEqual(want);
    expect(parseRepoUrl("https://www.github.com/octo-cat/take.home_1/tree/main/src?x=1")).toEqual(
      want,
    );
    expect(parseRepoUrl("git@github.com:octo-cat/take.home_1.git")).toEqual(want);
    expect(parseRepoUrl(" octo-cat/take.home_1 ")).toEqual(want);
  });
  test("rejects other input", () => {
    expect(parseRepoUrl("https://gitlab.com/a/b")).toBeNull();
    expect(parseRepoUrl("https://github.com/only-owner")).toBeNull();
    expect(parseRepoUrl("not a url")).toBeNull();
  });
});

describe("readmeFacts", () => {
  test("finds run steps by heading or command", () => {
    expect(readmeFacts("# App\n\n## Getting started\n\ntext").runSteps).toBe(true);
    expect(readmeFacts("# App\n\n```\nbun install\nbun dev\n```").runSteps).toBe(true);
    expect(readmeFacts("# App\n\nA converter I made over the weekend.").runSteps).toBe(false);
  });
  test("finds a decisions section only as a heading", () => {
    expect(readmeFacts("## Trade-offs\n...").decisions).toBe(true);
    expect(readmeFacts("### Assumptions and decisions\n...").decisions).toBe(true);
    expect(readmeFacts("I made some decisions along the way.").decisions).toBe(false);
  });
  test("finds a deployed URL, not the repo or localhost", () => {
    expect(
      readmeFacts("Open http://localhost:3000 or see https://github.com/a/b").deployUrl,
    ).toBeNull();
    expect(readmeFacts("[app](https://my-shop.vercel.app/store) is up").deployUrl).toBe(
      "https://my-shop.vercel.app/store",
    );
    expect(readmeFacts("Live demo: https://shop.example.com").deployUrl).toBe(
      "https://shop.example.com",
    );
  });
});

describe("tree checks", () => {
  test("test files across ecosystems", () => {
    expect(
      testFiles([
        "src/a.test.ts",
        "pkg/b_test.go",
        "tests/test_c.py",
        "app/FooTest.php",
        "src/latest.ts",
        "src/contest/index.ts",
        "node_modules/x/test/a.js",
      ]),
    ).toEqual(["src/a.test.ts", "pkg/b_test.go", "tests/test_c.py", "app/FooTest.php"]);
  });
  test("secret files, but not example env files", () => {
    expect(
      secretFiles([
        ".env",
        "api/.env.local",
        ".env.production",
        ".env.example",
        "web/.env.sample",
        "certs/key.pem",
        "src/environment.ts",
        "config/service-account.json",
      ]),
    ).toEqual([
      ".env",
      "api/.env.local",
      ".env.production",
      "certs/key.pem",
      "config/service-account.json",
    ]);
  });
  test("a CI workflow named secrets.yml is not a secret file", () => {
    expect(secretFiles([".github/workflows/secrets.yml", "config/secrets.yml"])).toEqual([
      "config/secrets.yml",
    ]);
  });
  test("manifest without a lockfile", () => {
    expect(missingLocks(["package.json", "go.mod", "go.sum"])).toEqual(["package.json"]);
    expect(
      missingLocks(["package.json", "bun.lock", "api/composer.json", "api/composer.lock"]),
    ).toEqual([]);
    expect(missingLocks(["node_modules/x/package.json", "main.py"])).toEqual([]);
  });
});

describe("checkRepo", () => {
  test("an empty repo scores low and names the problems", () => {
    const r = checkRepo(facts());
    expect(ids(facts())).toEqual(expect.arrayContaining(["no-readme", "no-commits", "no-tests"]));
    expect(r.score).toBeLessThan(20);
  });
  test("one giant commit is flagged with its message", () => {
    const r = checkRepo(
      facts({ commits: [{ message: "final\n\nbody", date: "2026-01-01T00:00:00Z" }] }),
    );
    expect(r.findings.find((x) => x.id === "one-commit")?.evidence).toBe("final");
  });
  test("a careful submission scores high", () => {
    const f = facts({
      repo: {
        full_name: "a/b",
        homepage: "https://b.pages.dev",
        license: { spdx_id: "MIT", name: "MIT" },
        default_branch: "main",
        description: "take-home",
      },
      readme: `# Shop\n\n${"About the project. ".repeat(20)}\n\n## Setup\n\nbun install\n\n## Decisions and trade-offs\n\n...`,
      paths: [
        ".gitignore",
        "README.md",
        "LICENSE",
        "package.json",
        "bun.lock",
        ".env.example",
        "src/cart.ts",
        "src/cart.test.ts",
        ".github/workflows/ci.yml",
      ],
      commits: commits(12),
    });
    const r = checkRepo(f);
    expect(ids(f)).toEqual(
      expect.arrayContaining([
        "readme",
        "run-steps",
        "decisions",
        "commits",
        "tests",
        "no-secrets",
        "env-example",
        "lockfile",
        "ci",
        "deployed",
        "licence",
      ]),
    );
    expect(r.findings.every((x) => x.delta >= 0)).toBe(true);
    expect(english(r.findings.find((x) => x.id === "commits")?.evidence ?? "")).toBe(
      "12 commits over 22 hours",
    );
    expect(r.score).toBeGreaterThanOrEqual(90);
  });
  test("committed env file, junk and vague history are called out", () => {
    const f = facts({
      readme: "# x",
      paths: [".env", "node_modules/a/index.js", "node_modules/b/index.js", "package.json"],
      commits: Array.from({ length: 5 }, (_, i) => ({
        message: i % 2 ? "update" : "wip",
        date: new Date(Date.UTC(2026, 0, 1, i)).toISOString(),
      })).reverse(),
    });
    const r = checkRepo(f);
    expect(ids(f)).toEqual(
      expect.arrayContaining([
        "secrets",
        "junk",
        "vague-commits",
        "no-lockfile",
        "no-gitignore",
        "readme-thin",
        "no-run-steps",
      ]),
    );
    expect(r.findings.find((x) => x.id === "junk")?.evidence).toBe("node_modules");
    expect(r.findings.find((x) => x.id === "secrets")?.evidence).toBe(".env");
  });
  test("a truncated tree softens the no-tests finding", () => {
    expect(
      checkRepo(facts({ truncated: true })).findings.find((x) => x.id === "no-tests")?.evidence,
    ).toEqual({ key: "oa.repoCheck.no-tests.truncated" });
  });
});
