import { expect, test } from "bun:test";
import { extract, safeUrl } from "./portfolio.js";

test("safeUrl blocks private and odd targets", () => {
  for (const bad of ["file:///etc/passwd", "http://localhost", "http://10.0.0.1", "http://[::1]", "https://a:b@x.com", "http://x.com:8080", "http://router.lan", "intranet"]) {
    expect(safeUrl(bad)).toBeNull();
  }
  expect(safeUrl("dvh.sh")?.toString()).toBe("https://dvh.sh/");
});

test("extract reads page facts", async () => {
  const html = `<html lang="en"><head><title> David </title><meta name="description" content="Dev"><meta property="og:image" content="/o.png"><meta name="viewport" content="x"></head>
  <body><h1>Hi <b>there</b></h1><h2>Work</h2><img src=a><img src=b alt=""><a href="https://github.com/dvhsh">gh</a><a href="mailto:d@dvh.sh">mail</a><script></script></body></html>`;
  const f = await extract(new Response(html, { headers: { "content-type": "text/html" } }));
  expect(f).toMatchObject({ title: "David", description: "Dev", lang: "en", viewport: true, h1: ["Hi there"], h2: ["Work"], images: 2, imagesNoAlt: 1, scripts: 1 });
  expect(f.og.image).toBe("/o.png");
  expect(f.links).toEqual(["https://github.com/dvhsh", "mailto:d@dvh.sh"]);
});
