/**
 * @file tests/unit/lib/seo/meta.test.ts
 * @desc SEO metadata: sitemap URLs are absolute and match page canonicals, and JSON-LD is built.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { expect, test } from "vitest";
import sitemap from "@/app/sitemap";
import { SITE } from "@/const/site";
import { jsonLd, pageMeta, ROUTES } from "@/lib/seo/meta";

test("every sitemap URL is absolute, ends in a slash, and has a page whose canonical matches", () => {
  const canonicals = new Set(
    Object.values(ROUTES).map(
      (r) => pageMeta({ path: r.path, title: "", description: "", alt: "" }).alternates?.canonical,
    ),
  );
  for (const { url } of sitemap()) {
    expect(url.startsWith(`${SITE}/`)).toBe(true);
    expect(url.endsWith("/")).toBe(true);
    if (!url.includes("/oa/") || url.endsWith("/oa/")) expect(canonicals.has(url)).toBe(true);
  }
});

test("jsonLd cannot close its script tag and still parses", () => {
  const out = jsonLd({ name: "</script><script>x()</script>" });
  expect(out).not.toContain("<");
  expect(JSON.parse(out).name).toBe("</script><script>x()</script>");
});
