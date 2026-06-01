# SubTrackr API Worker

Cloudflare Worker that proxies recommendation requests to the Anthropic API. The Anthropic key lives only as a `wrangler secret`, never in the mobile app bundle.

## One-time setup

```bash
cd C:\AI_Workspace\Subscription_Tracker\server
npm install
npx wrangler login          # opens browser, sign in with your Cloudflare account
npx wrangler secret put ANTHROPIC_API_KEY
# (paste your NEW Anthropic key when prompted — terminal-only, never appears in chat)
npx wrangler deploy
```

The last command prints your Worker URL, something like:
`https://subtrackr-api.<your-subdomain>.workers.dev`

Send that URL back to me and I'll wire it into the app.

## Test locally before deploy

```bash
echo ANTHROPIC_API_KEY=sk-ant-... > .dev.vars
npx wrangler dev
# then in another shell:
curl -X POST http://127.0.0.1:8787 -H "content-type: application/json" -d "{\"subscriptions\":[{\"name\":\"Netflix\",\"monthlyPrice\":15.49,\"category\":\"Streaming\",\"daysSinceUsed\":120,\"useCount\":1}]}"
```

## Cost ballpark

- Cloudflare Workers free tier: 100,000 requests/day.
- Claude Haiku 4.5: ~$0.001 per recommendation call (this app sends small payloads).
- A premium user calling Insights ~5 times/month = $0.005/user/month. Negligible.
