/**
 * @file src/lib/jobs/company-build.ts
 * @desc Build-time code that turns Wikidata rows (one per combination of values) and
 *       job-post stacks into a Company.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { type Company, sameCompany } from "./company";

export type Row = {
  c: string;
  label: string;
  web?: string;
  inc?: string;
  emp?: string;
  empAt?: string;
  hq?: string;
  ind?: string;
  exch?: string;
  logo?: string;
};
type Stacks = Record<string, { posts: number; skills: { name: string; posts: number }[] }>;

/**
 * Pick the employee count to use. Wikidata keeps every count it was given; the one with the latest date wins, and an undated count only when nothing is dated.
 * @param rows - Wikidata rows for one company
 * @returns the employee count and the year it is from, or an empty object
 */
export const latestCount = (rows: Row[]): { employees?: number; employeesAsOf?: string } => {
  const counts = rows.filter((r) => r.emp && Number.isFinite(Number(r.emp)));
  if (!counts.length) return {};
  const best = [...counts].sort((a, b) => (b.empAt ?? "").localeCompare(a.empAt ?? ""))[0];
  return { employees: Math.round(Number(best.emp)), employeesAsOf: best.empAt?.slice(0, 4) };
};

/**
 * Find the first non-empty value of a field across the rows.
 * @param rows - Wikidata rows
 * @param key - field to read
 * @returns the value, or undefined
 */
const first = (rows: Row[], key: keyof Row) => rows.map((r) => r[key]).find(Boolean);

/**
 * Build a Company from its Wikidata rows and the stack found in its job posts.
 * @param id - Wikidata item id
 * @param rows - Wikidata rows for the item
 * @param o - display name, aliases, S&P 500 membership, stacks by company and fetch time
 * @returns the company
 */
export const toCompany = (
  id: string,
  rows: Row[],
  o: { name?: string; aliases: string[]; sp500: boolean; stacks: Stacks; fetchedAt: string },
): Company => {
  const name = o.name ?? rows[0].label;
  const stack = findStack(o.stacks, [name, ...o.aliases]);
  const inc = first(rows, "inc");
  const hq = first(rows, "hq");
  return {
    name,
    url: first(rows, "web"),
    logo: first(rows, "logo"),
    industry: first(rows, "ind"),
    founded: inc && /^\d{4}/.test(inc) ? inc.slice(0, 4) : undefined,
    ...latestCount(rows),
    // Wikidata's stock-exchange claims are unreliable (it lists Anthropic, not Netflix), so only S&P 500 membership says public.
    stage: o.sp500 ? "public" : undefined,
    headquarters: hq ? { city: hq } : undefined,
    technologies: stack?.skills ?? [],
    meta: {
      wikidata: id,
      aliases: o.aliases,
      sp500: o.sp500,
      stackPosts: stack?.posts,
      fetchedAt: o.fetchedAt,
    },
  };
};

/**
 * Find a company's stack by any of its names. A company's own product ("Vercel" at Vercel) is not part of its stack, so it is dropped.
 * @param stacks - stacks keyed by company name
 * @param names - the company's name and aliases
 * @returns the stack, or undefined when there is none
 */
const findStack = (stacks: Stacks, names: string[]) => {
  const stack = Object.entries(stacks).find(([k]) => names.some((n) => sameCompany(k, n)))?.[1];
  return (
    stack && {
      ...stack,
      skills: stack.skills.filter((s) => !names.some((n) => sameCompany(s.name, n))),
    }
  );
};

/**
 * Build a Company that has no Wikidata item, holding only what its own job posts say.
 * @param name - company name
 * @param aliases - other names it goes by
 * @param stacks - stacks keyed by company name
 * @param fetchedAt - when the data was fetched
 * @returns the company
 */
export const stackOnly = (
  name: string,
  aliases: string[],
  stacks: Stacks,
  fetchedAt: string,
): Company => {
  const stack = findStack(stacks, [name, ...aliases]);
  return {
    name,
    technologies: stack?.skills ?? [],
    meta: { aliases, sp500: false, stackPosts: stack?.posts, fetchedAt },
  };
};
