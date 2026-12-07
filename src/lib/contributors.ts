/**
 * @file src/lib/contributors.ts
 * @desc Who built Dokimasia, read from the public GitHub API at build time: the lead developer,
 *       translators per language, and everyone else with a commit. Bots and AI accounts are left
 *       out. A failed request gives empty lists, so the build never depends on GitHub.
 * @author David @dvhsh (https://dvh.sh)
 * @created Mon Dec 7, 2026
 * @modified Mon Dec 7, 2026
 */

/** The repository the page credits. */
export const REPO_PATH = "dokimasia-cv/dokimasia";

/** The lead developer's GitHub login. Listed first, never again under the other groups. */
export const LEAD = "dvhsh";

/** One person, as GitHub knows them. */
export type Person = { login: string; url: string; commits: number };

/** Translators of one language. */
export type Translation = { code: string; people: Person[] };

/** Everything the page shows. */
export type Credits = { translations: Translation[]; code: Person[] };

// Accounts that commit but are not people. "[bot]" logins and type "Bot" are caught on their own.
const NOT_PEOPLE = new Set([
  "claude",
  "anthropic-claude",
  "copilot",
  "github-actions",
  "dependabot",
  "renovate",
]);

/**
 * Whether a GitHub account is a bot or an AI agent rather than a person.
 * @param login - the account's login
 * @param type - the API's account type, "User" or "Bot"
 */
export const isBot = (login: string, type?: string): boolean =>
  type === "Bot" || /\[bot\]$/i.test(login) || NOT_PEOPLE.has(login.toLowerCase());

/** The parts of the GitHub API the page reads. */
type Contributor = { login?: string; type?: string; contributions?: number; html_url?: string };
type Entry = { name: string; type: string };
type Commit = { author?: { login?: string; type?: string; html_url?: string } | null };

/** Fetches a GitHub API path as JSON. Swapped out in tests. */
export type Fetch = (path: string) => Promise<unknown>;

const github: Fetch = async (path) => {
  const token = process.env.GITHUB_TOKEN;
  const res = await fetch(`https://api.github.com/${path}`, {
    headers: {
      accept: "application/vnd.github+json",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`GitHub ${res.status} for ${path}`);
  return res.json();
};

const list = <T>(x: unknown): T[] => (Array.isArray(x) ? (x as T[]) : []);

/**
 * People with commits under the given paths, most commits first, without bots or the lead.
 * @param get - the fetcher
 * @param paths - repository paths, such as "messages/lt"
 */
const authorsOf = async (get: Fetch, paths: string[]): Promise<Person[]> => {
  const count = new Map<string, Person>();
  for (const path of paths) {
    const commits = list<Commit>(
      await get(`repos/${REPO_PATH}/commits?path=${encodeURIComponent(path)}&per_page=100`),
    );
    for (const c of commits) {
      const a = c.author;
      if (!a?.login || a.login === LEAD || isBot(a.login, a.type)) continue;
      const p = count.get(a.login) ?? {
        login: a.login,
        url: a.html_url ?? `https://github.com/${a.login}`,
        commits: 0,
      };
      p.commits++;
      count.set(a.login, p);
    }
  }
  return [...count.values()].sort(
    (a, b) => b.commits - a.commits || a.login.localeCompare(b.login),
  );
};

/**
 * Reads the credits from GitHub. Translators are the authors of `messages/<code>/` and
 * `content/<code>/` for every language but English. Never throws.
 * @param get - the fetcher; the public API by default
 */
export const loadCredits = async (get: Fetch = github): Promise<Credits> => {
  try {
    const dirs = list<Entry>(await get(`repos/${REPO_PATH}/contents/messages`))
      .filter(
        (e) => e.type === "dir" && e.name !== "en" && /^[a-z]{2,3}(-[A-Za-z]{2,4})?$/.test(e.name),
      )
      .map((e) => e.name);
    const translations: Translation[] = [];
    for (const code of dirs) {
      const people = await authorsOf(get, [`messages/${code}`, `content/${code}`]);
      if (people.length) translations.push({ code, people });
    }
    const translated = new Set(translations.flatMap((t) => t.people.map((p) => p.login)));
    const code = list<Contributor>(await get(`repos/${REPO_PATH}/contributors?per_page=100`))
      // Translators are credited under their language, not again here.
      .filter(
        (c): c is Contributor & { login: string } =>
          !!c.login && c.login !== LEAD && !isBot(c.login, c.type) && !translated.has(c.login),
      )
      .map((c) => ({
        login: c.login,
        url: c.html_url ?? `https://github.com/${c.login}`,
        commits: c.contributions ?? 0,
      }));
    return { translations, code };
  } catch (err) {
    console.warn("contributors: GitHub unavailable, page shows the lead only.", err);
    return { translations: [], code: [] };
  }
};
