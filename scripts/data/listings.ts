/**
 * @file scripts/data/listings.ts
 * @desc Snapshots engineering listings from public job-board APIs into
 *       public/data/listings.json, and each company's stack (skills named across all its
 *       engineering posts) into scripts/data/cache/stacks.json for companies.ts. The
 *       endpoints are keyless reads meant for career pages. Run: bun run data:listings &&
 *       bun run data:companies
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { extractRequirements, htmlToText } from "../../src/lib/jobs/extract";
import type { JobListing } from "../../src/lib/jobs/types";
import { safeHref } from "../../src/lib/portfolio/url";

const GREENHOUSE: [string, string][] = [
  ["vercel", "Vercel"],
  ["stripe", "Stripe"],
  ["figma", "Figma"],
  ["discord", "Discord"],
  ["cloudflare", "Cloudflare"],
  ["datadog", "Datadog"],
  ["gitlab", "GitLab"],
  ["duolingo", "Duolingo"],
  ["reddit", "Reddit"],
  ["dropbox", "Dropbox"],
  ["anthropic", "Anthropic"],
  ["scaleai", "Scale AI"],
  ["databricks", "Databricks"],
  ["airbnb", "Airbnb"],
  ["pinterest", "Pinterest"],
  ["instacart", "Instacart"],
  ["robinhood", "Robinhood"],
  ["coinbase", "Coinbase"],
  ["lyft", "Lyft"],
  ["airtable", "Airtable"],
  ["asana", "Asana"],
  ["brex", "Brex"],
  ["chime", "Chime"],
  ["cockroachlabs", "Cockroach Labs"],
  ["elastic", "Elastic"],
  ["faire", "Faire"],
  ["flexport", "Flexport"],
  ["gusto", "Gusto"],
  ["intercom", "Intercom"],
  ["lattice", "Lattice"],
  ["mongodb", "MongoDB"],
  ["mercury", "Mercury"],
  ["nuro", "Nuro"],
  ["okta", "Okta"],
  ["pagerduty", "PagerDuty"],
  ["samsara", "Samsara"],
  ["squarespace", "Squarespace"],
  ["toast", "Toast"],
  ["twilio", "Twilio"],
  ["zscaler", "Zscaler"],
  ["affirm", "Affirm"],
  ["carta", "Carta"],
  ["checkr", "Checkr"],
  ["gemini", "Gemini"],
  ["netlify", "Netlify"],
  ["planetscale", "PlanetScale"],
  ["tailscale", "Tailscale"],
  ["fivetran", "Fivetran"],
  ["sigmacomputing", "Sigma Computing"],
  ["mixpanel", "Mixpanel"],
  ["block", "Block"],
  ["roblox", "Roblox"],
  ["nextdoor", "Nextdoor"],
  ["peloton", "Peloton"],
];
const ASHBY: [string, string][] = [
  ["linear", "Linear"],
  ["supabase", "Supabase"],
  ["ramp", "Ramp"],
  ["notion", "Notion"],
  ["vanta", "Vanta"],
  ["replit", "Replit"],
  ["openai", "OpenAI"],
  ["cohere", "Cohere"],
  ["perplexity", "Perplexity"],
  ["elevenlabs", "ElevenLabs"],
  ["runway", "Runway"],
  ["posthog", "PostHog"],
  ["modal", "Modal"],
  ["baseten", "Baseten"],
  ["clerk", "Clerk"],
  ["resend", "Resend"],
  ["neon", "Neon"],
  ["railway", "Railway"],
  ["zapier", "Zapier"],
  ["harvey", "Harvey"],
  ["pinecone", "Pinecone"],
  ["weaviate", "Weaviate"],
  ["langchain", "LangChain"],
  ["sierra", "Sierra"],
  ["decagon", "Decagon"],
  ["hex", "Hex"],
  ["airbyte", "Airbyte"],
  ["warp", "Warp"],
  ["mintlify", "Mintlify"],
];
const LEVER: [string, string][] = [
  ["palantir", "Palantir"],
  ["spotify", "Spotify"],
];
const ENG =
  /\b(?:software|frontend|front-end|backend|back-end|full[- ]?stack|product engineer|engineer|developer|sre|site reliability|platform)\b/i;
const NOT_ENG =
  /\b(?:manager|director|recruit|sales|solutions|support|account|designer|head of|vp|counsel|marketing|analyst|partner|customer|success|security engineer|hardware|mechanical|electrical|relations|it operations|forward[- ]deployed)\b/i;
const PER_COMPANY = 12;
const fetchedAt = new Date().toISOString().slice(0, 10);

/**
 * Choose up to PER_COMPANY engineering posts from one board, deduplicated by title and spread across levels: one junior-ish, one mid, one senior when available.
 * @param jobs - every post on the board
 * @returns the chosen posts
 */
const pick = <T extends { title: string }>(jobs: T[]): T[] => {
  const seen = new Set<string>();
  const eng = jobs.filter((j) => {
    const key = j.title.trim().toLowerCase();
    if (!ENG.test(j.title) || NOT_ENG.test(j.title) || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  // Spread across levels: one junior-ish, one mid, one senior when available.
  const byLevel = (re: RegExp) => eng.find((j) => re.test(j.title));
  const chosen = [
    byLevel(/new grad|intern|junior|early|graduate|\bI\b/i),
    byLevel(/^(?!.*(senior|staff|principal|lead|sr)).*/i),
    byLevel(/senior|staff|sr\b/i),
  ];
  const out = [...new Set(chosen.filter((j): j is T => !!j))];
  for (const j of eng) if (out.length < PER_COMPANY && !out.includes(j)) out.push(j);
  return out.slice(0, PER_COMPANY);
};

/**
 * Build a stored listing from a board post. The description is read for requirements and then dropped, since the page never shows it and it was 94% of the file. Links must be plain https.
 * @param base - the post's fields except requirements and text
 * @param text - the description as plain text
 * @returns the listing with a safe URL and extracted requirements
 */
const listing = (base: Omit<JobListing, "req" | "text">, text: string): JobListing => {
  return {
    ...base,
    url: safeHref(base.url, ["https:"]),
    req: extractRequirements(base.title, text.slice(0, 8000)),
  };
};

const out: JobListing[] = [];
// Company name -> skill -> number of engineering posts naming it.
const stacks = new Map<string, { posts: number; skills: Map<string, number> }>();
/**
 * Tally which skills a company's engineering posts name and record the result in the stacks map. The company's own product is not counted as part of its stack.
 * @param company - display name of the company
 * @param jobs - its posts with plain-text descriptions
 */
const count = (company: string, jobs: { title: string; text: string }[]) => {
  const eng = jobs.filter((j) => ENG.test(j.title) && !NOT_ENG.test(j.title));
  const entry = { posts: eng.length, skills: new Map<string, number>() };
  for (const j of eng) {
    const r = extractRequirements(j.title, j.text.slice(0, 8000));
    // A company's own product ("Stripe" at Stripe) is not part of its stack.
    for (const k of new Set([...r.required, ...r.preferred]))
      if (k.toLowerCase() !== company.toLowerCase())
        entry.skills.set(k, (entry.skills.get(k) ?? 0) + 1);
  }
  stacks.set(company, entry);
};
for (const [slug, company] of GREENHOUSE) {
  const res = await fetch(`https://boards-api.greenhouse.io/v1/boards/${slug}/jobs?content=true`);
  if (!res.ok) continue;
  const { jobs } = (await res.json()) as {
    jobs: {
      id: number;
      title: string;
      content: string;
      absolute_url: string;
      location?: { name?: string };
    }[];
  };
  count(
    company,
    jobs.map((j) => ({ title: j.title, text: htmlToText(j.content) })),
  );
  for (const j of pick(jobs)) {
    const location = j.location?.name;
    out.push(
      listing(
        {
          id: `gh-${slug}-${j.id}`,
          company,
          title: j.title.trim(),
          location,
          remote: /remote/i.test(location ?? ""),
          url: j.absolute_url,
          source: "greenhouse",
          fetchedAt,
        },
        htmlToText(j.content),
      ),
    );
  }
}
for (const [slug, company] of ASHBY) {
  const res = await fetch(`https://api.ashbyhq.com/posting-api/job-board/${slug}`);
  if (!res.ok) continue;
  const { jobs } = (await res.json()) as {
    jobs: {
      id: string;
      title: string;
      location?: string;
      isRemote?: boolean;
      jobUrl?: string;
      descriptionHtml?: string;
      descriptionPlain?: string;
      isListed?: boolean;
    }[];
  };
  const listed = jobs.filter((x) => x.isListed !== false);
  count(
    company,
    listed.map((j) => ({
      title: j.title,
      text: j.descriptionHtml ? htmlToText(j.descriptionHtml) : (j.descriptionPlain ?? ""),
    })),
  );
  for (const j of pick(listed)) {
    const text = j.descriptionHtml ? htmlToText(j.descriptionHtml) : (j.descriptionPlain ?? "");
    out.push(
      listing(
        {
          id: `ashby-${slug}-${j.id}`,
          company,
          title: j.title.trim(),
          location: j.location,
          remote: j.isRemote,
          url: j.jobUrl,
          source: "ashby",
          fetchedAt,
        },
        text,
      ),
    );
  }
}

for (const [slug, company] of LEVER) {
  const res = await fetch(`https://api.lever.co/v0/postings/${slug}?mode=json`);
  if (!res.ok) continue;
  const jobs = (await res.json()) as {
    id: string;
    text: string;
    hostedUrl?: string;
    descriptionPlain?: string;
    additionalPlain?: string;
    lists?: { text: string; content: string }[];
    categories?: { location?: string };
    workplaceType?: string;
  }[];
  const text = (j: (typeof jobs)[number]) =>
    [
      j.descriptionPlain,
      ...(j.lists ?? []).map((l) => `${l.text}\n${htmlToText(l.content)}`),
      j.additionalPlain,
    ]
      .filter(Boolean)
      .join("\n");
  const withTitle = jobs.map((j) => ({ ...j, title: j.text }));
  count(
    company,
    withTitle.map((j) => ({ title: j.title, text: text(j) })),
  );
  for (const j of pick(withTitle)) {
    const location = j.categories?.location;
    out.push(
      listing(
        {
          id: `lever-${slug}-${j.id}`,
          company,
          title: j.title.trim(),
          location,
          remote: j.workplaceType === "remote" || /remote/i.test(location ?? ""),
          url: j.hostedUrl,
          source: "lever",
          fetchedAt,
        },
        text(j),
      ),
    );
  }
}

// A skill counts toward a company's stack once it is named in 2+ posts, or in any post when there are few.
mkdirSync("scripts/data", { recursive: true });
// A board that failed this run keeps its last stack (with its own fetchedAt) instead of dropping out.
const STACKS = "scripts/data/cache/stacks.json";
const previous: Record<string, unknown> = existsSync(STACKS)
  ? JSON.parse(readFileSync(STACKS, "utf8"))
  : {};
const stackOut = {
  ...previous,
  ...Object.fromEntries(
    [...stacks].map(([company, { posts, skills }]) => [
      company,
      {
        posts,
        fetchedAt,
        skills: [...skills]
          .filter(([, n]) => n >= Math.min(2, posts))
          .sort((a, b) => b[1] - a[1])
          .slice(0, 20)
          .map(([name, n]) => ({ name, posts: n })),
      },
    ]),
  ),
};
writeFileSync(STACKS, `${JSON.stringify(stackOut, null, 1)}\n`);

writeFileSync("public/data/listings.json", `${JSON.stringify(out)}\n`);
console.log(`${out.length} listings`);
for (const l of out)
  console.log(
    `${l.company.padEnd(11)} ${l.req.seniority ?? "-"} ${String(l.req.years ?? "-").padStart(2)}y req=${l.req.required.length} pref=${l.req.preferred.length}  ${l.title}`,
  );
