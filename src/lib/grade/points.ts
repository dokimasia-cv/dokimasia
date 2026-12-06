// Build-time only (reads the rule sources): which W entries each rule can award.
// A rule's findings can use several weights (photo-rule gives photo-avoid or photo-expected),
// so this reads the W references inside each rule() call instead of matching names.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { W } from "./weights";

type Key = keyof typeof W;
const DIR = join(process.cwd(), "src/lib/grade/rules");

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
