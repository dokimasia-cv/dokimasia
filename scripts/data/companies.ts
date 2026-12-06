/**
 * @file scripts/data/companies.ts
 * @desc Builds public/data/companies.json in JSON Resume's company-schema shape from
 *       Wikidata (CC0, keyless) plus the stacks listings.ts counted from job posts. Run
 *       after listings.ts: bun run data:companies
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { type Row, stackOnly, toCompany } from "../../src/lib/jobs/company-build";

const UA = {
  "User-Agent": "dokimasia-build/0.1 (https://github.com/dokimasia-cv/dokimasia)",
  Accept: "application/json",
};
const SP500 = "Q242345";
// Named companies, pinned to their Wikidata ids: name search picked an asteroid survey for
// Linear and a trade union for Figma. null: no Wikidata item, so only the job-post stack is kept.
const NAMED: [string | null, string, string[]][] = [
  ["Q380", "Meta", ["Meta", "Facebook"]],
  ["Q312", "Apple", ["Apple"]],
  ["Q3884", "Amazon", ["Amazon", "AWS"]],
  ["Q907311", "Netflix", []],
  ["Q95", "Google", ["Alphabet"]],
  ["Q2283", "Microsoft", []],
  ["Q182477", "Nvidia", []],
  ["Q21708200", "OpenAI", []],
  ["Q116758847", "Anthropic", []],
  ["Q15733006", "Google DeepMind", ["DeepMind"]],
  ["Q119718658", "Mistral AI", ["Mistral"]],
  ["Q110363143", "Cohere", []],
  ["Q124333951", "Perplexity", ["Perplexity AI"]],
  ["Q112629176", "Scale AI", []],
  ["Q108943604", "Hugging Face", []],
  ["Q120599684", "xAI", []],
  ["Q116798355", "ElevenLabs", []],
  ["Q123367593", "Runway", []],
  ["Q56069184", "Vercel", []],
  ["Q7624104", "Stripe", []],
  ["Q138548226", "Figma", []],
  ["Q30753174", "Discord", []],
  ["Q4778915", "Cloudflare", []],
  ["Q16248637", "Datadog", []],
  ["Q55589254", "GitLab", []],
  ["Q2918660", "Duolingo", []],
  ["Q111759432", "Reddit", []],
  ["Q142539", "Dropbox", []],
  [null, "Linear", []],
  ["Q136776342", "Supabase", []],
  [null, "Ramp", []],
  ["Q89269703", "Notion", []],
  ["Q135439180", "Vanta", []],
  ["Q60768699", "Replit", []],
  ["Q18350420", "Databricks", []],
  ["Q63327", "Airbnb", []],
  ["Q96095585", "Pinterest", []],
  ["Q22909236", "Instacart", []],
  ["Q18155123", "Robinhood", []],
  ["Q16972754", "Coinbase", []],
  ["Q17077936", "Lyft", []],
  ["Q2047336", "Palantir", []],
  ["Q689141", "Spotify", []],
];

/**
 * Wait before the next request so Wikidata is not hammered.
 * @param ms - milliseconds to wait
 * @returns a promise that resolves after the wait
 */
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
type Sparql = { results: { bindings: Record<string, { value: string }>[] } };
/**
 * GET a Wikidata query URL and parse the result, retrying up to four times with a growing delay.
 * @param url - the full query URL
 * @returns the parsed SPARQL result; throws when every attempt fails
 */
const json = async (url: string): Promise<Sparql> => {
  for (let i = 0; i < 4; i++) {
    const res = await fetch(url, { headers: UA });
    if (res.ok) return res.json();
    await sleep(2000 * (i + 1));
  }
  throw new Error(`failed: ${url.slice(0, 120)}`);
};
/**
 * Run a SPARQL query against the Wikidata endpoint.
 * @param q - the SPARQL text
 * @returns the parsed SPARQL result
 */
const sparql = (q: string) =>
  json(`https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(q)}`);

const aliases = new Map<string, string[]>();
const display = new Map<string, string>();
for (const [id, name, names] of NAMED)
  if (id) {
    aliases.set(id, [...new Set([name, ...names])]);
    display.set(id, name);
  }

const members = await sparql(
  `SELECT ?c WHERE { ?c p:P361 ?st . ?st ps:P361 wd:${SP500} . FILTER NOT EXISTS { ?st pq:P582 ?end } }`,
);
const sp = new Set<string>(members.results.bindings.map((b) => b.c.value.split("/").at(-1) ?? ""));
const ids = [...new Set([...aliases.keys(), ...sp])];

const rows: Row[] = [];
for (let i = 0; i < ids.length; i += 80) {
  const values = ids
    .slice(i, i + 80)
    .map((id) => `wd:${id}`)
    .join(" ");
  const d = await sparql(`SELECT ?c ?label ?web ?inc ?emp ?empAt ?hq ?ind ?exch ?logo WHERE {
    VALUES ?c { ${values} }
    ?c rdfs:label ?label FILTER(lang(?label) = "en")
    OPTIONAL { ?c wdt:P856 ?web }
    OPTIONAL { ?c wdt:P571 ?inc }
    OPTIONAL { ?c p:P1128 ?es . ?es ps:P1128 ?emp . OPTIONAL { ?es pq:P585 ?empAt } }
    OPTIONAL { ?c wdt:P159 ?h . ?h wdt:P31/wdt:P279* wd:Q515 . ?h rdfs:label ?hq FILTER(lang(?hq) = "en") }
    OPTIONAL { ?c wdt:P452 ?i . ?i rdfs:label ?ind FILTER(lang(?ind) = "en") }
    OPTIONAL { ?c wdt:P414 ?exch }
    OPTIONAL { ?c wdt:P154 ?logo }
  }`);
  for (const b of d.results.bindings)
    rows.push(
      Object.fromEntries(Object.entries(b).map(([k, v]) => [k, v.value])) as unknown as Row,
    );
  await sleep(1000);
}

const stacks: Record<
  string,
  { posts: number; fetchedAt: string; skills: { name: string; posts: number }[] }
> = existsSync("scripts/data/cache/stacks.json")
  ? JSON.parse(readFileSync("scripts/data/cache/stacks.json", "utf8"))
  : {};
const fetchedAt = new Date().toISOString().slice(0, 10);
const byId = Map.groupBy(rows, (r) => r.c.split("/").at(-1) ?? "");
const out = [
  ...[...byId].map(([id, rs]) =>
    toCompany(id, rs, {
      name: display.get(id),
      aliases: aliases.get(id) ?? [],
      sp500: sp.has(id),
      stacks,
      fetchedAt,
    }),
  ),
  // No Wikidata item, or one with no English label: keep what the job posts say.
  ...NAMED.filter(([id]) => !id || !byId.has(id)).map(([, name, names]) =>
    stackOnly(name, names, stacks, fetchedAt),
  ),
].sort((a, b) => a.name.localeCompare(b.name));

writeFileSync("public/data/companies.json", `${JSON.stringify(out)}\n`);
console.log(
  `${out.length} companies, ${out.filter((c) => c.technologies.length).length} with a stack`,
);
