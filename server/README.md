# Evaluation Worker

A Cloudflare Worker that marks a UPSC Mains answer against a rubric using
Claude Opus 5.5, and returns a structured score.

It exists so the Anthropic API key never reaches a browser. The front end is a
static site on GitHub Pages; there is no origin server to hide a key in, so
this is it. The reasoning is written up in [`../docs/decisions.md`](../docs/decisions.md) ADR-001.

## What it enforces

| Control | Why |
|---|---|
| Strict CORS against `ALLOWED_ORIGIN` | A public endpoint with `*` is someone else's free Claude access. |
| 8,000-character answer cap | Bounds the input-token cost of a single request. |
| 20 evaluations per IP per hour (KV) | A portfolio link that trends is otherwise an unbounded bill. |
| Server-side clamp to rubric maxima | Structured outputs guarantee a *number*, not that the model respected the ceiling. |
| Typed error mapping | Rate limit, unreachable and upstream errors are distinguishable by the client, which falls back to the offline scorer. |

## Deploy

```bash
cd server
npm install
```

```bash
npx wrangler secret put ANTHROPIC_API_KEY
```

```bash
npx wrangler deploy
```

Optional, to enable rate limiting:

```bash
npx wrangler kv namespace create RATE_LIMIT
```

Then add the returned id to `wrangler.toml` as a `[[kv_namespaces]]` binding
named `RATE_LIMIT` and deploy again.

Finally, point the front end at it by setting `VITE_AI_ENDPOINT` to the
deployed Worker URL and rebuilding. Without that variable the app uses the
offline rubric scorer and works for every visitor with no key at all.

## Cost

One evaluation of a 250-word answer against a four-criterion rubric runs at
roughly 1,200 input tokens and 900 output tokens. At the Claude Opus 5.5 rate
of $4 per million input and $20 per million output that is about **$0.023 per
evaluation**. The 20-per-hour cap therefore bounds a single abusive IP to about
$0.46 per hour.
