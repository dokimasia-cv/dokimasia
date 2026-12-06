// A company in JSON Resume's company-schema shape (jsonresume.org, MIT), with only
// the fields we can fill honestly. Built by scripts/data/companies.ts.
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

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(
      /[,.]|\b(inc|corp|corporation|co|ltd|llc|plc|platforms|technologies|holdings|group|markets|the)\b/g,
      "",
    )
    .replace(/\s+/g, " ")
    .trim();

export const sameCompany = (a: string, b: string) => norm(a) === norm(b);

export const findCompany = (
  companies: Company[],
  name: string | undefined,
): Company | undefined => {
  if (!name?.trim()) return undefined;
  return companies.find(
    (c) => sameCompany(c.name, name) || c.meta.aliases.some((a) => sameCompany(a, name)),
  );
};
