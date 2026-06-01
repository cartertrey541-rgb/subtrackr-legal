// SubTrackr Worker — proxies recommendation requests to the Anthropic API.
// The user's Anthropic key lives only in `wrangler secret`, never in the
// mobile app bundle.

const MODEL = 'claude-haiku-4-5-20251001';
const SYSTEM_PROMPT = `You are a frugal-living advisor inside a subscription-tracking app.
The user will send you a JSON list of their subscriptions plus how recently they used each one.
Recommend which ones to cancel and why, in a friendly, non-judgmental tone.

Return ONLY valid JSON in this exact shape, with no extra commentary:
{
  "recommendations": [
    {
      "name": "subscription name (must match input)",
      "action": "cancel" | "review" | "keep",
      "reason": "one-sentence explanation, friendly tone",
      "monthlySavings": number,
      "confidence": "high" | "medium" | "low"
    }
  ],
  "summary": "one-sentence overall takeaway"
}

Rules:
- Flag "cancel" only when usage is clearly low AND price is non-trivial (>$5/mo).
- "review" for borderline cases — let the user decide.
- "keep" only if explicitly worth defending; usually omit kept items.
- Never recommend cancelling something the user used in the last 14 days.
- Keep reasons under 20 words.`;

export default {
  async fetch(request, env) {
    const cors = {
      'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN || '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: cors });
    }
    if (request.method !== 'POST') {
      return json({ error: 'POST only' }, 405, cors);
    }
    if (!env.ANTHROPIC_API_KEY) {
      return json({ error: 'Server not configured' }, 500, cors);
    }

    let payload;
    try {
      payload = await request.json();
    } catch {
      return json({ error: 'Bad JSON' }, 400, cors);
    }

    const subs = Array.isArray(payload.subscriptions) ? payload.subscriptions : null;
    if (!subs || subs.length === 0) {
      return json({ recommendations: [], summary: 'No subscriptions to analyze.' }, 200, cors);
    }
    if (subs.length > 200) {
      return json({ error: 'Too many subscriptions' }, 400, cors);
    }

    // Strip anything we don't need so we minimize what's sent upstream.
    const clean = subs.map(s => ({
      name: String(s.name || '').slice(0, 80),
      monthlyPrice: Number(s.monthlyPrice) || 0,
      category: String(s.category || '').slice(0, 30),
      daysSinceUsed: s.daysSinceUsed == null ? null : Math.max(0, Math.floor(Number(s.daysSinceUsed))),
      useCount: Math.max(0, Math.floor(Number(s.useCount) || 0)),
    }));

    const userContent = `Here are my subscriptions:\n\n${JSON.stringify(clean, null, 2)}\n\nGive me cancellation recommendations.`;

    const upstream = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 1024,
        system: SYSTEM_PROMPT,
        messages: [{ role: 'user', content: userContent }],
      }),
    });

    if (!upstream.ok) {
      const text = await upstream.text();
      return json({ error: 'Upstream error', detail: text.slice(0, 500) }, 502, cors);
    }

    const data = await upstream.json();
    const text = data?.content?.[0]?.text ?? '';

    let parsed;
    try {
      // Claude sometimes wraps JSON in ```json fences — strip them.
      const stripped = text.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
      parsed = JSON.parse(stripped);
    } catch {
      return json({ error: 'Could not parse model output', raw: text }, 502, cors);
    }

    return json(parsed, 200, cors);
  },
};

function json(body, status, headers) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', ...headers },
  });
}
