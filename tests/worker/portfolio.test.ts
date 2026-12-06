/**
 * @file tests/worker/portfolio.test.ts
 * @desc Worker portfolio fetch: blocking private URLs, reading capped bodies, extracting page facts and the gate.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { expect, test } from "vitest";
import { isPrivateIp, parseOrigins, publicAnswers, readCapped, safeUrl } from "../../worker/guard";
import { extract, fetchPage, gate } from "../../worker/portfolio";

test("safeUrl blocks private and odd targets", () => {
  const bad = [
    "file:///etc/passwd",
    "javascript:alert(1)",
    "ftp://x.com",
    "http://localhost",
    "http://localhost.",
    "http://10.0.0.1",
    "http://[::1]",
    "http://[::ffff:127.0.0.1]",
    "https://a:b@x.com",
    "http://x.com:8080",
    "http://router.lan",
    "http://db.internal.",
    "http://metadata.google.internal",
    "intranet",
    // Decimal, hex, octal and short forms all fold to 127.0.0.1 or 169.254.169.254.
    "http://2130706433",
    "http://0x7f000001",
    "http://0x7f.0.0.1",
    "http://017700000001",
    "http://127.1",
    "http://0251.0376.0251.0376",
    "http://1.1.1.1",
    "http://x.test",
    "http://a.onion",
    `https://x.com/${"a".repeat(2100)}`,
    "",
  ];
  for (const b of bad) expect([b, safeUrl(b)]).toEqual([b, null]);
  expect(safeUrl("dvh.sh")?.toString()).toBe("https://dvh.sh/");
  expect(safeUrl("http://Example.com./a#frag")?.toString()).toBe("http://example.com/a");
  expect(safeUrl("https://me.workers.dev/portfolio", "me.workers.dev")).toBeNull();
});

test("isPrivateIp covers reserved IPv4 and IPv6 space", () => {
  const priv = [
    "0.0.0.0",
    "10.1.2.3",
    "100.64.0.1",
    "127.0.0.1",
    "169.254.169.254",
    "172.16.0.1",
    "172.31.255.255",
    "192.168.1.1",
    "192.0.0.1",
    "192.0.2.1",
    "198.18.0.1",
    "198.51.100.1",
    "203.0.113.9",
    "224.0.0.1",
    "255.255.255.255",
    "::",
    "::1",
    "::ffff:10.0.0.1",
    "::ffff:7f00:1",
    "64:ff9b::a00:1",
    "2002:c0a8:101::1",
    "2001:db8::1",
    "2001:0:1::1",
    "fc00::1",
    "fd12:3456::1",
    "fe80::1",
    "fec0::1",
    "ff02::1",
    "[::1]",
    "not an ip",
    "1.2.3",
    "999.1.1.1",
  ];
  for (const ip of priv) expect([ip, isPrivateIp(ip)]).toEqual([ip, true]);
  for (const ip of [
    "1.1.1.1",
    "8.8.8.8",
    "172.32.0.1",
    "100.128.0.1",
    "2606:4700:4700::1111",
    "::ffff:8.8.8.8",
    "2a00:1450:4001:81b::200e",
  ])
    expect([ip, isPrivateIp(ip)]).toEqual([ip, false]);
});

test("publicAnswers needs a resolving name with only public addresses", () => {
  const a = (...ips: string[]) => ({
    Status: 0,
    Answer: ips.map((data) => ({ type: data.includes(":") ? 28 : 1, data })),
  });
  expect(publicAnswers(a("93.184.216.34"), a("2606:2800:220:1::1"))).toBe(true);
  expect(publicAnswers(a("93.184.216.34"), { Status: 0 })).toBe(true);
  expect(publicAnswers(a("93.184.216.34", "127.0.0.1"), null)).toBe(false);
  expect(publicAnswers(a("93.184.216.34"), a("::1"))).toBe(false);
  expect(publicAnswers({ Status: 3 }, { Status: 3 })).toBe(false);
  expect(
    publicAnswers({ Status: 0, Answer: [{ type: 5, data: "cname.example.com." }] }, null),
  ).toBe(false);
});

test("parseOrigins keeps exact origins only", () => {
  expect(
    parseOrigins(
      "https://a.github.io/, http://localhost:3000,*,https://*.x.com,https://a.com/path,",
    ),
  ).toEqual(["https://a.github.io", "http://localhost:3000"]);
  expect(parseOrigins(undefined)).toEqual([]);
});

test("readCapped stops at the cap", async () => {
  const post = (body: string, headers = {}) =>
    new Request("https://w/", { method: "POST", body, headers });
  expect(await readCapped(post("hello"), 10)).toBe("hello");
  expect(await readCapped(post("x".repeat(11)), 10)).toBeNull();
  const lying = new Request("https://w/", {
    method: "POST",
    body: new Blob(["x".repeat(50)]).stream(),
    duplex: "half",
  } as RequestInit);
  expect(await readCapped(lying, 10)).toBeNull();
});

test("gate allows listed origins only and answers preflight without echoing strangers", async () => {
  const env = { ALLOWED_ORIGINS: "https://me.github.io,http://localhost:3000" };
  const req = (method: string, origin?: string) =>
    new Request("https://w/portfolio?url=x.com", {
      method,
      headers: origin ? { Origin: origin } : {},
    });
  expect(gate(req("GET", "https://me.github.io"), env)).toMatchObject({
    origin: "https://me.github.io",
  });
  for (const o of [
    "https://evil.example",
    "null",
    "https://me.github.io.evil.example",
    "https://ME.github.io",
    undefined,
  ]) {
    const g = gate(req("GET", o), env);
    expect(g.response?.status).toBe(403);
    expect(g.response?.headers.get("Access-Control-Allow-Origin")).toBeNull();
  }
  expect(
    gate(req("OPTIONS", "null"), env).response?.headers.get("Access-Control-Allow-Origin"),
  ).toBeNull();
  const pre = gate(req("OPTIONS", "http://localhost:3000"), env).response;
  expect(pre?.headers.get("Access-Control-Allow-Origin")).toBe("http://localhost:3000");
  expect(pre?.headers.get("Vary")).toBe("Origin");
  expect(gate(req("DELETE", "https://me.github.io"), env).response?.status).toBe(405);
  expect(gate(req("GET", "https://me.github.io"), {}).response?.status).toBe(403);
});

test("fetchPage re-checks every redirect hop and refuses non-HTML", async () => {
  const real = globalThis.fetch;
  const seen: string[] = [];
  const hops: Record<string, Response> = {
    "https://a.example.com/": new Response(null, {
      status: 302,
      headers: { location: "http://169.254.169.254/latest/meta-data/" },
    }),
    "https://b.example.com/": new Response(null, {
      status: 301,
      headers: { location: "https://rebind.example.com/" },
    }),
    "https://c.example.com/": new Response("{}", {
      headers: { "content-type": "application/json" },
    }),
    "https://d.example.com/": new Response("<title>ok</title>", {
      headers: { "content-type": "text/html; charset=utf-8" },
    }),
  };
  globalThis.fetch = (async (u: string, init: RequestInit) => {
    seen.push(u);
    expect(init.redirect).toBe("manual");
    expect(Object.keys(init.headers as object).sort()).toEqual(["Accept", "User-Agent"]);
    return hops[u];
  }) as typeof fetch;
  const resolve = async (host: string) => host !== "rebind.example.com";
  const at = (host: string) => new URL(`https://${host}/`);
  try {
    expect(await fetchPage(at("a.example.com"), "", resolve)).toEqual({
      error: "redirect to a blocked address",
    });
    expect(await fetchPage(at("b.example.com"), "", resolve)).toEqual({
      error: "redirect to a blocked address",
    });
    expect(await fetchPage(at("c.example.com"), "", resolve)).toEqual({
      error: "not an HTML page",
      status: 200,
    });
    expect(await fetchPage(at("rebind.example.com"), "", resolve)).toEqual({
      error: "give a public http(s) address",
    });
    expect(await fetchPage(at("d.example.com"), "", resolve)).toMatchObject({
      title: "ok",
      redirects: 0,
      https: true,
    });
    expect(seen).toEqual([
      "https://a.example.com/",
      "https://b.example.com/",
      "https://c.example.com/",
      "https://d.example.com/",
    ]);
  } finally {
    globalThis.fetch = real;
  }
});

test("extract reads page facts and clips what a hostile page can send", async () => {
  const html = `<html lang="en"><head><title> David </title><meta name="description" content="Dev"><meta property="og:image" content="/o.png"><meta property="og:__proto__" content="x"><meta name="viewport" content="x"></head>
  <body><h1>Hi <b>there</b></h1><h2>Work</h2><img src=a><img src=b alt=""><a href="https://github.com/dvhsh">gh</a><a href="mailto:d@dvh.sh">mail</a><a href="https://x.com/${"a".repeat(900)}">long</a><script></script></body></html>`;
  const f = await extract(new Response(html, { headers: { "content-type": "text/html" } }));
  expect(f).toMatchObject({
    title: "David",
    description: "Dev",
    lang: "en",
    viewport: true,
    h1: ["Hi there"],
    h2: ["Work"],
    images: 2,
    imagesNoAlt: 1,
    scripts: 1,
    truncated: false,
  });
  expect(f.og).toEqual({ image: "/o.png" });
  expect(f.links.slice(0, 2)).toEqual(["https://github.com/dvhsh", "mailto:d@dvh.sh"]);
  expect(f.links[2]).toHaveLength(500);
  const big = await extract(new Response(`<title>t</title>${"<p>x</p>".repeat(200_000)}`));
  expect(big.truncated).toBe(true);
});
