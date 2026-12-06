/**
 * @file src/lib/grade/points.ts
 * @desc Build-time only. Reads the rule sources to list which weights each rule can award. A


 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { W } from "./weights";

type Key = keyof typeof W;
const DIR = join(process.cwd(), "src/lib/grade/rules");

/**
 * Read the rule sources and list, for each rule id, the weights it references and what they
 * award.
 * @returns a map from rule id to its weight keys and point values
 */
export const pointsByRule = (): Map<string, { key: Key; points: number }[]> => {
  const out = new Map<string, { key: Key; points: number }[]>();
  for (const file of readdirSync(DIR).filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts"))) {
    const src = readFileSync(join(DIR, file), "utf8");
    const starts = [...src.matchAll(/rule\(\s*\{\s*id:\s*"([^"]+)"/g)];
    starts.forEach((m, i) => {
      const body = src.slice(m.index, starts[i + 1]?.index ?? src.length);
      const keys = [
        ...new Set(
          [...body.matchAll(/W(?:\["([^"]+)"\]|\.([A-Za-z_$][\w$]*))/g)].map(
            (k) => (k[1] ?? k[2]) as Key,
          ),
        ),
      ].filter((k) => k in W);
      out.set(
        m[1],
        keys.map((key) => ({ key, points: W[key] })),
      );
    });
  }
  return out;
};
