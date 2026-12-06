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
