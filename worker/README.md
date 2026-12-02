# OfferReady Worker

Optional. Powers two features the browser cannot do alone:

- `GET /portfolio?url=` loads one public page and returns facts about it (never the page). Used by the portfolio site check.
- `POST /review` sends a resume (contact details stripped) to Workers AI and returns suggestions. Used by the AI review tab.

Without it, everything else in OfferReady still works and those two features show "not set up".

Two entrypoints share `portfolio.js`:

- `scan.js`: the portfolio check only. No AI, no KV, no secrets. Safe to point a public site at (`wrangler.scan.example.toml`).
- `index.js`: portfolio check plus AI review. Keep this one for yourself (local dev or a private site), because whoever can reach it spends your Workers AI allowance.

For a public site, deploy `scan.js` and set only `NEXT_PUBLIC_PROXY_URL`; leave `NEXT_PUBLIC_TURNSTILE_SITEKEY` empty so AI review stays off.

## Run your own

1. Create a KV namespace: `wrangler kv namespace create offerready-limits`.
2. Create a Turnstile widget in the Cloudflare dashboard for your site's domain (and `localhost`). Keep the site key and secret.
3. `cp wrangler.example.toml wrangler.toml`, then fill in `ALLOWED_ORIGINS` and the KV id.
4. `wrangler secret put TURNSTILE_SECRET` and paste the Turnstile secret.
5. `wrangler deploy`.
6. Build the site with your values (for local dev, put them in `.env.local`; for GitHub Pages, set them as repository variables `PROXY_URL` and `TURNSTILE_SITEKEY`):

```
NEXT_PUBLIC_PROXY_URL=https://offerready-proxy.YOUR-SUBDOMAIN.workers.dev
NEXT_PUBLIC_TURNSTILE_SITEKEY=your-site-key
```

## Limits

Portfolio checks: 10 a minute per IP, cached an hour per URL. Reviews: 5 a day per IP, 200 a day overall (change `PER_IP_DAY` and `GLOBAL_DAY` in `review.js`). Workers AI usage counts against your account's neuron allowance.

## Test

`bun test worker`
