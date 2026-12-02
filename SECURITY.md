# Security

## Reporting a problem

Please do not open a public issue for a vulnerability. Use GitHub's private reporting: the **Report a vulnerability** button under the repository's Security tab (https://github.com/dokimasia-cv/dokimasia/security/advisories/new). Say what you found, how to reproduce it and what it lets an attacker do. You should hear back within a week.

## Where your data is

Dokimasia is a static site. Resumes are parsed, graded, edited and exported in your browser and saved in that browser's IndexedDB. There is no account and no server of ours that receives them. Two optional features talk to a Cloudflare Worker that whoever hosts the site must set up themselves (`worker/README.md`); the public copy is built without one, so both are off there:

- the portfolio site check sends the address you type, nothing else;
- the AI review sends resume text with name, email, phone, location, website and profiles removed, and only when you press the button.

The GitHub check calls the public GitHub API straight from your browser.

## Threat model

What we defend against:

- **Hostile files.** A PDF or JSON resume you open may be crafted. PDFs are read by pdf.js in a same-origin worker with XFA and WebAssembly decoders off, a 20 MB and 30 page limit and a timeout. JSON is bounded in depth and size, stripped of `__proto__`-style keys and forced into the expected shape before it is graded, rendered or stored. Stored records get the same check when they are read back.
- **Hostile remote content.** Facts about a portfolio page, GitHub API replies, job listings and AI output are rebuilt field by field and rendered as text. Links built from any of it must be `http(s)`. Fetched HTML is never parsed or shown in the page; the Worker reads it and returns facts only.
- **Script injection stealing saved resumes.** Every page carries a Content-Security-Policy that allows only the site's own script files plus the exact inline scripts of that build (by SHA-256 hash): no `unsafe-inline`, no `eval`, no third-party script unless the host configured Turnstile. Connections are limited to the site, the GitHub API and the configured Worker.
- **The Worker as an open proxy.** It answers only listed origins, fetches only public `http(s)` hosts on ports 80 and 443 (no IP literals, no internal names, DNS answers checked against private ranges, every redirect checked again), reads at most 1 MB within 5 seconds, sends no cookies or credentials, returns extracted facts instead of the page, and is rate limited. The review endpoint needs a Turnstile token issued for an allowed site, caps input size, and rebuilds the model's answer before returning it.
- **Supply chain.** Actions are pinned to commit SHAs with least-privilege permissions; Dependabot, CodeQL and gitleaks run on the repository.

Known limits:

- GitHub Pages cannot send response headers, so the policy is a `<meta>` tag. That means no `frame-ancestors` (the site can be framed by another page), no `report-uri` and no HSTS of our own. If you host a copy somewhere that can send headers, send the same policy as a header and add `frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Cross-Origin-Opener-Policy: same-origin` and `Permissions-Policy: camera=(), microphone=(), geolocation=()`.
- The policy allows `'wasm-unsafe-eval'` (the PDF export's layout engine is WebAssembly) and inline `style` attributes.
- A Worker cannot pin the address `fetch()` connects to, so a DNS name that changes its answer between the check and the request is stopped only by Cloudflare's own egress rules.
- Anything else running on the same origin (another project under the same `github.io` user) can read this site's storage. Host it on its own origin if that matters to you.
- Malware or extensions in your browser are out of scope.
