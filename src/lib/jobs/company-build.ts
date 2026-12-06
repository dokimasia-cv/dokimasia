// Build-time: turns Wikidata rows (one per combination of values) into a Company.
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

// Wikidata keeps every employee count it was given; the one with the latest date wins,
// and an undated count only when nothing is dated.
export const latestCount = (rows: Row[]): { employees?: number; employeesAsOf?: string } => {
  const counts = rows.filter((r) => r.emp && Number.isFinite(Number(r.emp)));
  if (!counts.length) return {};
  const best = [...counts].sort((a, b) => (b.empAt ?? "").localeCompare(a.empAt ?? ""))[0];
  return { employees: Math.round(Number(best.emp)), employeesAsOf: best.empAt?.slice(0, 4) };
};

const first = (rows: Row[], key: keyof Row) => rows.map((r) => r[key]).find(Boolean);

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

// A company's own product ("Vercel" at Vercel) is not part of its stack.
const findStack = (stacks: Stacks, names: string[]) => {
  const stack = Object.entries(stacks).find(([k]) => names.some((n) => sameCompany(k, n)))?.[1];
  return (
    stack && {
      ...stack,
      skills: stack.skills.filter((s) => !names.some((n) => sameCompany(s.name, n))),
    }
  );
};

// A company with no Wikidata item: only what its own job posts say.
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
