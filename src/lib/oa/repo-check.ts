/**
 * @file src/lib/oa/repo-check.ts
 * @desc Checks a public GitHub repository against the signals a reviewer looks for: README,
 *       history, tests, committed secrets, lockfiles and deployment.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { Finding } from "./types";

export type RepoFacts = {
  repo: {
    full_name: string;
    homepage: string | null;
    license: { spdx_id: string | null; name: string } | null;
    default_branch: string;
    description: string | null;
  };
  /** Raw README text, or null when the repo has none. */
  readme: string | null;
  /** File paths on the default branch. */
  paths: string[];
  /** True when GitHub cut the tree listing short. */
  truncated: boolean;
  /** Newest first, at most 100. */
  commits: { message: string; date: string }[];
};

/**
 * Read an owner and repo name from a GitHub URL, an SSH remote or an owner/repo pair, with or without a trailing path.
 * @param input - what the user typed
 * @returns the owner and repo, or null when it is not a GitHub repo
 */
export const parseRepoUrl = (input: string): { owner: string; repo: string } | null => {
  const s = input.trim().replace(/^git@github\.com:/i, "github.com/");
  const m =
    s.match(
      /^(?:https?:\/\/)?(?:www\.)?github\.com\/([A-Za-z0-9-]+)\/([A-Za-z0-9._-]+?)(?:\.git)?(?:[/?#].*)?$/i,
    ) ?? s.match(/^([A-Za-z0-9-]+)\/([A-Za-z0-9._-]+?)(?:\.git)?$/);
  return m ? { owner: m[1], repo: m[2] } : null;
};

export class RepoError extends Error {}

/**
 * Call the GitHub REST API and turn network failures and rate limits into readable RepoErrors.
 * @param path - API path starting with a slash
 * @param accept - Accept header, JSON by default
 * @returns the raw response
 */
const gh = async (path: string, accept = "application/vnd.github+json"): Promise<Response> => {
  let res: Response;
  try {
    res = await fetch(`https://api.github.com${path}`, { headers: { Accept: accept } });
  } catch {
    throw new RepoError("Could not reach GitHub. Check your connection.");
  }
  if (
    res.status === 429 ||
    (res.status === 403 && res.headers.get("x-ratelimit-remaining") === "0")
  ) {
    const reset = Number(res.headers.get("x-ratelimit-reset"));
    const mins = reset ? Math.max(1, Math.ceil((reset * 1000 - Date.now()) / 60_000)) : 0;
    throw new RepoError(
      `GitHub rate limit hit (60 requests an hour per IP without sign-in). ${mins ? `Try again in about ${mins} min.` : "Try again later."}`,
    );
  }
  return res;
};

/**
 * Fetch the metadata, README, file tree and recent commits of a repo. Four requests per check.
 * @param owner - GitHub user or organisation
 * @param repo - repository name
 * @returns the facts the checker needs
 */
export const fetchRepo = async (owner: string, repo: string): Promise<RepoFacts> => {
  const base = `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
  const meta = await gh(base);
  if (meta.status === 404) throw new RepoError("Repository not found. It must be public.");
  if (!meta.ok) throw new RepoError(`GitHub returned ${meta.status}.`);
  const info = (await meta.json()) as RepoFacts["repo"];
  const [readmeRes, treeRes, commitsRes] = await Promise.all([
    gh(`${base}/readme`, "application/vnd.github.raw+json"),
    gh(`${base}/git/trees/${encodeURIComponent(info.default_branch)}?recursive=1`),
    gh(`${base}/commits?per_page=100`),
  ]);
  // An empty repo answers 409 for the tree and commits.
  const tree = treeRes.ok
    ? ((await treeRes.json()) as { tree: { path: string; type: string }[]; truncated: boolean })
    : { tree: [], truncated: false };
  const commits = commitsRes.ok
    ? ((await commitsRes.json()) as {
        commit: { message: string; author: { date: string } | null };
      }[])
    : [];
  return {
    repo: info,
    readme: readmeRes.ok ? await readmeRes.text() : null,
    paths: tree.tree.filter((t) => t.type === "blob").map((t) => t.path),
    truncated: tree.truncated,
    commits: commits.map((c) => ({ message: c.commit.message, date: c.commit.author?.date ?? "" })),
  };
};

/**
 * Build one Finding.
 * @param id - stable finding id
 * @param delta - score change
 * @param message - what was found
 * @param evidence - optional detail shown under the message
 * @returns the finding
 */
const f = (id: string, delta: number, message: string, evidence?: string): Finding => ({
  id,
  delta,
  message,
  evidence,
});
/**
 * Join items with commas and say how many were left out.
 * @param items - values to show
 * @param max - how many to show before truncating
 * @returns the shortened list as text
 */
const list = (items: string[], max = 4) =>
  items.slice(0, max).join(", ") + (items.length > max ? `, +${items.length - max} more` : "");

const RUN_HEADING =
  /^#{1,4}\s.*\b(install\w*|set ?up|getting started|quick ?start|run(ning)?|usage|development|how to (run|start|use)|build(ing)?)\b/im;
const RUN_COMMAND =
  /(^|[\s`$])(npm (i|ci|install|run|start)|yarn( \w+)?$|pnpm \w+|bun (i|install|run|dev)|npx \w+|docker(-| )compose|docker (build|run)|make( \w+)?$|go (run|build)|pip3? install|python3? \S+\.py|cargo (run|build)|composer install|php artisan|\.\/gradlew|mvn \w+|dotnet run|bundle (install|exec)|flutter run|uv (run|sync))/im;
const DECISIONS =
  /^#{1,4}\s.*\b(decisions?|trade-?offs?|assumptions?|design( notes| choices)?|architecture|approach|rationale|scope|limitations|next steps|future (work|improvements)|with more time|what i would|improvements|notes)\b/im;
const DEPLOY_HOST =
  /https?:\/\/[\w.-]+\.(vercel\.app|netlify\.app|pages\.dev|github\.io|onrender\.com|fly\.dev|herokuapp\.com|railway\.app|web\.app|firebaseapp\.com|workers\.dev|surge\.sh|azurewebsites\.net)[^\s)>\]"']*/i;
const DEPLOY_LINE =
  /\b(live|demo|deployed|deployment|production|hosted)\b[^\n]*?(https?:\/\/(?!github\.com|localhost|127\.0\.0\.1)[^\s)>\]"']+)/i;

/**
 * Pull the facts the checker cares about out of a README: whether it exists, its length, run steps, a decisions section and a deployed URL.
 * @param readme - raw README text, or null when the repo has none
 * @returns the extracted facts
 */
export const readmeFacts = (readme: string | null) => {
  const text = readme ?? "";
  return {
    exists: readme !== null,
    length: text.trim().length,
    runSteps: RUN_HEADING.test(text) || RUN_COMMAND.test(text),
    decisions: DECISIONS.test(text),
    deployUrl: text.match(DEPLOY_HOST)?.[0] ?? text.match(DEPLOY_LINE)?.[2] ?? null,
  };
};

const TEST_PATH = [
  /(^|\/)(__tests__|tests?|specs?|e2e|cypress|playwright)\//i,
  /\.(test|spec)\.[cm]?[jt]sx?$/i,
  /_test\.(go|py|dart|rs)$/,
  /(^|\/)test_[^/]+\.py$/,
  /Tests?\.(java|kt|php|cs|swift)$/,
  /_spec\.rb$/,
];
/**
 * Pick out paths that look like tests, ignoring node_modules.
 * @param paths - file paths in the repo
 * @returns the test file paths
 */
export const testFiles = (paths: string[]) =>
  paths.filter((p) => !/(^|\/)node_modules\//.test(p) && TEST_PATH.some((re) => re.test(p)));

const SECRET_PATH = [
  /(^|\/)\.env(\.(?!example$|sample$|template$|dist$|defaults?$|test$)[\w-]+)*$/i,
  /\.pem$/i,
  /(^|\/)id_(rsa|ed25519|ecdsa)$/,
  /(^|\/)credentials\.json$/i,
  /(^|\/)service[-_]?account[\w.-]*\.json$/i,
  /(^|\/)\.npmrc$/,
  /\.p12$/i,
  /(^|\/)secrets?\.(json|ya?ml|txt)$/i,
];
/**
 * Pick out paths that look like env or key files that should not be committed. CI config is excluded.
 * @param paths - file paths in the repo
 * @returns the suspicious paths
 */
export const secretFiles = (paths: string[]) =>
  paths.filter(
    (p) => !/^\.(github|gitlab|circleci)\//.test(p) && SECRET_PATH.some((re) => re.test(p)),
  );

const MANIFEST_LOCK: [RegExp, RegExp][] = [
  [
    /(^|\/)package\.json$/,
    /(^|\/)(package-lock\.json|yarn\.lock|pnpm-lock\.yaml|bun\.lockb?|npm-shrinkwrap\.json)$/,
  ],
  [/(^|\/)go\.mod$/, /(^|\/)go\.sum$/],
  [/(^|\/)composer\.json$/, /(^|\/)composer\.lock$/],
  [/(^|\/)Cargo\.toml$/, /(^|\/)Cargo\.lock$/],
  [
    /(^|\/)(pyproject\.toml|Pipfile)$/,
    /(^|\/)(poetry\.lock|uv\.lock|Pipfile\.lock|pdm\.lock|requirements[\w.-]*\.txt)$/,
  ],
  [/(^|\/)Gemfile$/, /(^|\/)Gemfile\.lock$/],
  [/(^|\/)pubspec\.yaml$/, /(^|\/)pubspec\.lock$/],
];

/**
 * Find dependency manifests that have no lockfile for their ecosystem.
 * @param paths - file paths in the repo
 * @returns the manifest paths without a lockfile
 */
export const missingLocks = (paths: string[]): string[] => {
  const real = paths.filter((p) => !/(^|\/)(node_modules|vendor)\//.test(p));
  return MANIFEST_LOCK.flatMap(([manifest, lock]) => {
    const m = real.find((p) => manifest.test(p));
    return m && !real.some((p) => lock.test(p)) ? [m] : [];
  });
};
/**
 * Say whether the repo has any known dependency manifest.
 * @param paths - file paths in the repo
 * @returns true when one is present
 */
const hasManifest = (paths: string[]) =>
  MANIFEST_LOCK.some(([manifest]) => paths.some((p) => manifest.test(p)));

const CI_PATH =
  /^(\.github\/workflows\/[^/]+\.ya?ml|\.gitlab-ci\.yml|\.circleci\/config\.yml|azure-pipelines\.yml|bitbucket-pipelines\.yml|Jenkinsfile)$/;
const JUNK_PATH = /(^|\/)(node_modules\/|\.DS_Store$|\.idea\/|__pycache__\/)/;
const VAGUE_MESSAGE =
  /^(initial commit|init|first commit|update|updates|wip|fix|fixes|changes|done|final|commit|\.+|add files via upload|asdf?)$/i;

/**
 * Score a repo from its facts. Pure: facts in, findings out. The base is 50, clamped to 0 to 100.
 * @param facts - data from fetchRepo
 * @returns the score and the findings behind it
 */
export const checkRepo = (facts: RepoFacts): { score: number; findings: Finding[] } => {
  const out: Finding[] = [];
  const { paths, commits, repo } = facts;
  const rm = readmeFacts(facts.readme);

  if (!rm.exists)
    out.push(f("no-readme", -15, "No README. The reviewer has nothing to start from."));
  else {
    out.push(f("readme", 5, "README exists.", `${rm.length} characters`));
    if (rm.length < 300) out.push(f("readme-thin", -4, "README is very short."));
    out.push(
      rm.runSteps
        ? f("run-steps", 8, "README has setup or run steps.")
        : f(
            "no-run-steps",
            -10,
            "No setup or run steps found in the README.",
            "Looked for a setup, install, run or usage heading, or a run command.",
          ),
    );
    out.push(
      rm.decisions
        ? f("decisions", 8, "README has a decisions, trade-offs or assumptions section.")
        : f(
            "no-decisions",
            -6,
            "No decisions or trade-offs section in the README.",
            "The decision log export from this page is a starting point.",
          ),
    );
  }

  const n = commits.length;
  const span = n > 1 ? Date.parse(commits[0].date) - Date.parse(commits[n - 1].date) : 0;
  const count = n >= 100 ? "100+" : String(n);
  if (n === 0) out.push(f("no-commits", -15, "No commits on the default branch."));
  else if (n === 1)
    out.push(
      f(
        "one-commit",
        -10,
        "The whole history is one commit. Reviewers cannot see how the work progressed.",
        commits[0].message.split("\n")[0],
      ),
    );
  else if (n <= 3) out.push(f("few-commits", -4, "Very few commits.", `${count} commits`));
  else
    out.push(
      f(
        "commits",
        n >= 8 ? 8 : 5,
        "History shows the work in steps.",
        `${count} commits over ${span >= 86_400_000 ? `${Math.round(span / 86_400_000)} days` : `${Math.max(1, Math.round(span / 3_600_000))} hours`}`,
      ),
    );
  const vague = commits
    .map((c) => c.message.split("\n")[0].trim())
    .filter((m) => VAGUE_MESSAGE.test(m));
  if (n > 3 && vague.length / n > 0.4)
    out.push(
      f(
        "vague-commits",
        -3,
        "Many commit messages say nothing about the change.",
        list([...new Set(vague)]),
      ),
    );

  const tests = testFiles(paths);
  out.push(
    tests.length
      ? f("tests", 8, "Test files found.", list(tests, 3))
      : f(
          "no-tests",
          -8,
          "No test files found.",
          facts.truncated
            ? "The file list was cut short by GitHub, so this may be wrong."
            : "Looked for test or spec folders and file names.",
        ),
  );

  const secrets = secretFiles(paths);
  if (secrets.length)
    out.push(
      f(
        "secrets",
        -15,
        "Env or key files are committed. Check them for secrets and rotate anything real.",
        list(secrets),
      ),
    );
  else
    out.push(
      f(
        "no-secrets",
        3,
        "No env or key files in the tree.",
        "File names only. This does not scan file contents or history.",
      ),
    );
  if (paths.some((p) => /(^|\/)\.env\.(example|sample|template|dist)$/i.test(p)))
    out.push(f("env-example", 3, "An example env file documents the configuration."));

  const noLock = missingLocks(paths);
  if (noLock.length)
    out.push(
      f(
        "no-lockfile",
        -4,
        "A dependency manifest has no lockfile, so installs are not repeatable.",
        list(noLock),
      ),
    );
  else if (hasManifest(paths)) out.push(f("lockfile", 3, "Lockfile committed."));

  const ci = paths.filter((p) => CI_PATH.test(p));
  out.push(
    ci.length
      ? f("ci", 4, "CI workflow present.", list(ci, 2))
      : f(
          "no-ci",
          0,
          "No CI workflow. Optional, but a passing check is cheap proof that tests run.",
        ),
  );

  const live = repo.homepage?.trim() || rm.deployUrl;
  out.push(
    live
      ? f("deployed", 5, "A deployed URL is linked.", live)
      : f(
          "no-deploy",
          0,
          "No deployed URL in the repo homepage or README. Needed if the brief asks for one.",
        ),
  );

  const licenceFile = paths.find((p) => /^(LICEN[CS]E|COPYING)(\.\w+)?$/i.test(p));
  if (repo.license || licenceFile)
    out.push(f("licence", 1, "Licence present.", repo.license?.spdx_id ?? licenceFile));
  else out.push(f("no-licence", 0, "No licence file. Rarely required for a take-home."));

  if (!repo.description?.trim())
    out.push(f("no-description", -1, "Repository has no description."));
  const junk = paths.filter((p) => JUNK_PATH.test(p));
  if (junk.length)
    out.push(
      f(
        "junk",
        -5,
        "Files that should be ignored are committed.",
        list([...new Set(junk.map((p) => (p.match(JUNK_PATH)?.[2] ?? p).replace(/\/$/, "")))]),
      ),
    );
  if (paths.length && !paths.includes(".gitignore"))
    out.push(f("no-gitignore", -2, "No .gitignore at the repo root."));

  const score = Math.max(0, Math.min(100, 50 + out.reduce((s, x) => s + x.delta, 0)));
  return { score, findings: out };
};
