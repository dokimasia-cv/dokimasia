/**
 * @file tests/unit/lib/render/emphasis.test.ts
 * @desc Bolding keyword matches in markdown.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { expect, test } from "vitest";
import { emphasizeMarkdown } from "@/lib/render/emphasis";

test("bolds whole-word keyword matches, longest first, and legacy markers", () => {
  expect(
    emphasizeMarkdown("Next.js on Cloudflare Workers, not Workersville. **SEO** too.", [
      "Workers",
      "Cloudflare Workers",
      "Next.js",
    ]),
  ).toBe("**Next.js** on **Cloudflare Workers**, not Workersville. **SEO** too.");
});
