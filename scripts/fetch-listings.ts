// Snapshot SaaS engineering listings from public job-board APIs into public/data/listings.json.
// Run by hand: bun scripts/fetch-listings.ts. Keyless read endpoints meant for career pages.
import { writeFileSync } from "node:fs";
import { extractRequirements, htmlToText } from "../src/lib/jobs/extract";
import type { JobListing } from "../src/lib/jobs/types";
import { safeHref } from "../src/lib/portfolio/url";

const GREENHOUSE: [string, string][] = [
  ["vercel", "Vercel"], ["stripe", "Stripe"], ["figma", "Figma"], ["discord", "Discord"], ["cloudflare", "Cloudflare"],
  ["datadog", "Datadog"], ["gitlab", "GitLab"], ["duolingo", "Duolingo"], ["reddit", "Reddit"], ["dropbox", "Dropbox"],
];
const ASHBY: [string, string][] = [
  ["linear", "Linear"], ["supabase", "Supabase"], ["ramp", "Ramp"], ["notion", "Notion"], ["vanta", "Vanta"], ["replit", "Replit"],
];
const ENG = /\b(?:software|frontend|front-end|backend|back-end|full[- ]?stack|product engineer|engineer|developer|sre|site reliability|platform)\b/i;
const NOT_ENG = /\b(?:manager|director|recruit|sales|solutions|support|account|designer|head of|vp|counsel|marketing|analyst|partner|customer|success|security engineer|hardware|mechanical|electrical|relations|it operations|forward[- ]deployed)\b/i;
const PER_COMPANY = 3;
const fetchedAt = new Date().toISOString().slice(0, 10);

function pick<T extends { title: string }>(jobs: T[]): T[] {
  const seen = new Set<string>();
  const eng = jobs.filter((j) => {
    const key = j.title.trim().toLowerCase();
    if (!ENG.test(j.title) || NOT_ENG.test(j.title) || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  // Spread across levels: one junior-ish, one mid, one senior when available.
  const byLevel = (re: RegExp) => eng.find((j) => re.test(j.title));
  const chosen = [byLevel(/new grad|intern|junior|early|graduate|\bI\b/i), byLevel(/^(?!.*(senior|staff|principal|lead|sr)).*/i), byLevel(/senior|staff|sr\b/i)];
  const out = [...new Set(chosen.filter((j): j is T => !!j))];
  for (const j of eng) if (out.length < PER_COMPANY && !out.includes(j)) out.push(j);
  return out.slice(0, PER_COMPANY);
}

// The description is read for requirements and then dropped: the page never
// shows it, and it was 94% of the file. Links must be plain https.
function listing(base: Omit<JobListing, "req" | "text">, text: string): JobListing {
  return { ...base, url: safeHref(base.url, ["https:"]), req: extractRequirements(base.title, text.slice(0, 8000)) };
}

const out: JobListing[] = [];
for (const [slug, company] of GREENHOUSE) {
  const res = await fetch(`https://boards-api.greenhouse.io/v1/boards/${slug}/jobs?content=true`);
  if (!res.ok) continue;
  const { jobs } = (await res.json()) as { jobs: { id: number; title: string; content: string; absolute_url: string; location?: { name?: string } }[] };
  for (const j of pick(jobs)) {
    const location = j.location?.name;
    out.push(listing({ id: `gh-${slug}-${j.id}`, company, title: j.title.trim(), location, remote: /remote/i.test(location ?? ""), url: j.absolute_url, source: "greenhouse", fetchedAt }, htmlToText(j.content)));
  }
}
for (const [slug, company] of ASHBY) {
  const res = await fetch(`https://api.ashbyhq.com/posting-api/job-board/${slug}`);
  if (!res.ok) continue;
  const { jobs } = (await res.json()) as { jobs: { id: string; title: string; location?: string; isRemote?: boolean; jobUrl?: string; descriptionHtml?: string; descriptionPlain?: string; isListed?: boolean }[] };
  for (const j of pick(jobs.filter((x) => x.isListed !== false))) {
    const text = j.descriptionHtml ? htmlToText(j.descriptionHtml) : (j.descriptionPlain ?? "");
    out.push(listing({ id: `ashby-${slug}-${j.id}`, company, title: j.title.trim(), location: j.location, remote: j.isRemote, url: j.jobUrl, source: "ashby", fetchedAt }, text));
  }
}

writeFileSync("public/data/listings.json", `${JSON.stringify(out)}\n`);
console.log(`${out.length} listings`);
for (const l of out) console.log(`${l.company.padEnd(11)} ${l.req.seniority ?? "-"} ${String(l.req.years ?? "-").padStart(2)}y req=${l.req.required.length} pref=${l.req.preferred.length}  ${l.title}`);
