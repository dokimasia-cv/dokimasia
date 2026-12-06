/**
 * @file scripts/data/certs.ts
 * @desc Turns the research seed list into src/lib/certs/data.json. Run by hand when the
 *       research changes: bun scripts/data/certs.ts path/to/seed.json
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import { readFileSync, writeFileSync } from "node:fs";

type Seed = {
  id: string;
  name: string;
  issuer: string;
  aliases: string[];
  field: string;
  level: string;
  exam_cost_usd: number | null;
  renewal_years: number | null;
  url: string;
  source_url?: string;
  verified: boolean;
  checked: string;
};

// Aliases that are everyday words or belong to something else ("CIA" triad, "CPT" codes,
// "CC" on an email). The full name still matches.
const DROP = new Set([
  "CC",
  "SA",
  "CW",
  "CAP",
  "ACE",
  "PCA",
  "PDE",
  "GDA",
  "TDA",
  "PD1",
  "S7",
  "ACP",
  "SSM",
  "CPT",
  "CIA",
  "CMA",
]);
// Aliases two certs claim: given to the one a posting most likely means.
const OWNER: Record<string, string> = {
  cdl: "cdl-class-a",
  "dea-c01": "aws-data-engineer-associate",
};

const path = process.argv[2];
if (!path) throw new Error("usage: bun scripts/data/certs.ts seed.json");
const seed: Seed[] = JSON.parse(readFileSync(path, "utf8"));
const out = seed.map((c) => {
  const aliases = [...new Set(c.aliases.map((a) => a.trim()))].filter((a) => {
    const owner = OWNER[a.toLowerCase()];
    return a.toLowerCase() !== c.name.toLowerCase() && !DROP.has(a) && (!owner || owner === c.id);
  });
  return {
    id: c.id,
    name: c.name,
    issuer: c.issuer,
    aliases,
    field: c.field,
    level: c.level,
    ...(c.exam_cost_usd != null && { costUsd: c.exam_cost_usd }),
    ...(c.renewal_years != null && { renewYears: c.renewal_years }),
    url: c.url,
    ...(c.source_url && c.source_url !== c.url && { source: c.source_url }),
    verified: c.verified,
    checked: c.checked,
  };
});
writeFileSync(
  new URL("../../src/lib/certs/data.json", import.meta.url),
  `${JSON.stringify(out, null, 1)}\n`,
);
console.log(`${out.length} certs`);
