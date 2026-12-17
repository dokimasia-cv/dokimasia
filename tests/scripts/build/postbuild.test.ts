/**
 * @file tests/scripts/build/postbuild.test.ts
 * @desc Postbuild script: the CSP policy hashes inline scripts, and the proxy origin and redirect page are built correctly.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { expect, test } from "vitest";
import { policy, proxyOrigin, redirectPage } from "../../../scripts/build/postbuild";

const html = `<head><script src="/a.js"></script><script>self.__next_f.push([1,"x"])</script><script id="r">go()</script><style>a{}</style></head>`;

test("policy hashes each inline script and allows nothing inline or evaluated", () => {
  const p = policy(html, {});
  const script = p.split("; ").find((d) => d.startsWith("script-src"))!;
  expect(script.match(/'sha256-[A-Za-z0-9+/]{43}='/g)).toHaveLength(2);
  expect(script).not.toMatch(/'unsafe-inline'|'unsafe-eval'|https?:|\*/);
  expect(p).toContain("default-src 'none'");
  expect(p).toContain("object-src 'none'");
  expect(p).toContain("base-uri 'none'");
  expect(p.split("; ").find((d) => d.startsWith("style-src-elem"))).toMatch(
    /^style-src-elem 'self' 'sha256-[^']+'$/,
  );
  expect(policy(html.replace("go()", "evil()"), {})).not.toBe(p);
  expect(p).not.toContain('"');
  const withLd = html.replace(
    "</head>",
    `<script type="application/ld+json">{"@type":"WebSite"}</script></head>`,
  );
  expect(policy(withLd, {})).toBe(p);
});

test("policy opens only the configured Worker origin, and Turnstile only with a sitekey", () => {
  const connect = (env: Parameters<typeof policy>[1]) =>
    policy(html, env)
      .split("; ")
      .find((d) => d.startsWith("connect-src"));
  expect(connect({})).toBe("connect-src 'self' data: https://api.github.com");
  expect(connect({ proxy: "https://w.example.workers.dev/some/path?x=1" })).toBe(
    "connect-src 'self' data: https://api.github.com https://w.example.workers.dev",
  );
  for (const bad of [
    "http://w.example.com",
    "javascript:alert(1)",
    "https://a.com; script-src *",
    "'unsafe-inline'",
    "",
    undefined,
  ])
    expect(proxyOrigin(bad)).toBe("");
  expect(proxyOrigin("http://localhost:8787/")).toBe("http://localhost:8787");
  expect(policy(html, { proxy: "https://w.example.com" })).not.toContain(
    "challenges.cloudflare.com",
  );
  expect(policy(html, { sitekey: "k" })).not.toContain("challenges.cloudflare.com");
  const both = policy(html, { proxy: "https://w.example.com", sitekey: "k" });
  expect(both).toMatch(/script-src [^;]* https:\/\/challenges\.cloudflare\.com;/);
  expect(both).toContain("frame-src blob: https://challenges.cloudflare.com");
});

test("redirectPage keeps the hash of a shared link and still redirects without JavaScript", () => {
  const html = redirectPage("/en/view/");
  const script = html.match(/<script>([^<]*)<\/script>/i)?.[1] ?? "";
  const location = { search: "?a=1", hash: "#code", replace: (to: string) => to };
  expect(new Function("location", `return ${script}`)(location)).toBe("/en/view/?a=1#code");
  expect(html).toContain('http-equiv="refresh" content="0;url=/en/view/"');
  expect(html.indexOf("<script>")).toBeLessThan(html.indexOf("refresh"));
});
