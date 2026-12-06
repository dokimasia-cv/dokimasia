/**
 * @file src/lib/jobs/company.ts
 * @desc The Company type, in JSON Resume's company-schema shape (jsonresume.org, MIT)
 *       with only the fields we can fill honestly, and name matching for finding one.
 *       Built by scripts/data/companies.ts.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

export type Company = {
  name: string;
  url?: string;
  logo?: string;
  industry?: string;
  founded?: string;
  /** Latest count Wikidata has, with the year it is from. */
  employees?: number;
  employeesAsOf?: string;
  /** "public" only for S&P 500 members; unknown otherwise. */
  stage?: "public";
  headquarters?: { city: string };
  /** Skills named in the company's own engineering posts, and in how many. Empty when it has no public job board. */
  technologies: { name: string; posts: number }[];
  meta: {
    wikidata?: string;
    aliases: string[];
    sp500: boolean;
    stackPosts?: number;
    fetchedAt: string;
  };
};

/**
 * Normalise a company name for comparing: lowercase, no punctuation, no suffixes such as Inc or Ltd, single spaces.
 * @param s - company name
 * @returns the normalised name
 */
const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(
      /[,.]|\b(inc|corp|corporation|co|ltd|llc|plc|platforms|technologies|holdings|group|markets|the)\b/g,
      "",
    )
    .replace(/\s+/g, " ")
    .trim();

/**
 * Check whether two names refer to the same company after normalising.
 * @param a - first name
 * @param b - second name
 * @returns true when they match
 */
export const sameCompany = (a: string, b: string) => norm(a) === norm(b);

/**
 * Find a company by its name or one of its aliases.
 * @param companies - the company list
 * @param name - name to look for
 * @returns the company, or undefined when the name is empty or unknown
 */
export const findCompany = (
  companies: Company[],
  name: string | undefined,
): Company | undefined => {
  if (!name?.trim()) return undefined;
  return companies.find(
    (c) => sameCompany(c.name, name) || c.meta.aliases.some((a) => sameCompany(a, name)),
  );
};
