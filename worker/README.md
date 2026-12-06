# Dokimasia Worker

Optional. Powers two features the browser cannot do alone:

- `GET /portfolio?url=` loads one public page and returns facts about it (never the page). Used by the portfolio site check.
- `POST /review` sends a resume (contact details stripped) to Workers AI and returns suggestions. Used by the AI review tab.

Without it, everything else in Dokimasia still works and those two features show "not set up".

Two entrypoints share `portfolio.ts`:

- `scan.ts`: the portfolio check only. No AI, no KV, no secrets. Safe to point a public site at (`wrangler.scan.example.toml`).
- `index.ts`: portfolio check plus AI review. Keep this one for yourself (local dev or a private site), because whoever can reach it spends your Workers AI allowance.

For a public site, deploy `scan.ts` and set only `NEXT_PUBLIC_PROXY_URL`; leave `NEXT_PUBLIC_TURNSTILE_SITEKEY` empty so AI review stays off.

## Run your own

1. Create a KV namespace: `wrangler kv namespace create dokimasia-limits`.
2. Create a Turnstile widget in the Cloudflare dashboard for your site's domain (and `localhost`). Keep the site key and secret.
3. `cp wrangler.example.toml wrangler.toml`, then fill in `ALLOWED_ORIGINS` and the KV id.
4. `wrangler secret put TURNSTILE_SECRET` and paste the Turnstile secret.
5. `wrangler deploy`.
6. Build the site with your values (for local dev, put them in `.env.local`; for GitHub Pages, set them as repository variables `PROXY_URL` and `TURNSTILE_SITEKEY`):

```
NEXT_PUBLIC_PROXY_URL=https://dokimasia-proxy.YOUR-SUBDOMAIN.workers.dev
NEXT_PUBLIC_TURNSTILE_SITEKEY=your-site-key
```

## What it will and will not fetch

`GET /portfolio` only answers origins listed in `ALLOWED_ORIGINS` (exact match). The target must be `http(s)` on port 80 or 443 with a public hostname: no IP addresses in any notation, no credentials, no single-label or internal names, not the Worker itself. The name is looked up over DNS-over-HTTPS and refused if any answer is a private or reserved address, and every redirect hop (3 at most) goes through the same checks. The request carries no cookies or headers from the caller. At most 1 MB is read, the whole chain has 5 seconds, only HTML is accepted, and the response is a list of facts, never the page.

A Worker cannot pin the address `fetch()` connects to, so the DNS check is best effort against rebinding; Cloudflare does not route Worker requests to private networks.

`POST /review` needs `Content-Type: application/json`, a body under 40 KB and a Turnstile token issued on one of the allowed sites for the action `review`. Contact details and unknown fields are dropped before the model sees anything, the resume is passed as data the model is told not to obey, and the answer is rebuilt field by field: rewrites must match a sentence in the resume and may not add numbers or links.

## Limits

Portfolio checks: 10 a minute per IP, cached an hour per URL. Reviews: 5 a day per IP, 200 a day overall (change `PER_IP_DAY` and `GLOBAL_DAY` in `review.ts`). The per-IP count is kept in KV under a hash of the address and the date. KV has no atomic increment, so a burst can go a few over the per-IP cap; the daily total bounds it. Workers AI usage counts against your account's neuron allowance.

## Test

`bun run test -- --project worker`
