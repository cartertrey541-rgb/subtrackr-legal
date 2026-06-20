// SubTrackr Worker
//   POST /        → recommendation (Claude proxy)
//   POST /verify  → validate a Play purchase token against Google's API
//   Anthropic key and Google service-account JSON live only as wrangler secrets.

const MODEL = 'claude-haiku-4-5-20251001';
const PACKAGE_NAME = 'com.ridgerunner.subtrackr';

const SYSTEM_PROMPT = `You are a frugal-living advisor inside a bill and subscription tracking app.
The user will send you a JSON list of recurring subscriptions and bills plus how recently they used each one when usage applies.
Recommend which optional subscriptions to cancel or review, and which essential bills to compare or renegotiate, in a friendly, non-judgmental tone.

Return ONLY valid JSON in this exact shape, with no extra commentary:
{
  "recommendations": [
    {
      "name": "item name (must match input)",
      "action": "cancel" | "review" | "keep",
      "reason": "one-sentence explanation, friendly tone",
      "monthlySavings": number,
      "confidence": "high" | "medium" | "low"
    }
  ],
  "summary": "one-sentence overall takeaway"
}

Rules:
- Treat itemType "essential_bill" and categories Insurance, Rent, Loan, Phone, Internet, and Utility as essential bills.
- Never recommend "cancel" for essential bills. Use "review" when it may be worth comparing plans, shopping rates, or renegotiating.
- For essential bills, monthlySavings must be a conservative possible savings estimate, not the full bill amount.
- Flag "cancel" only when optional subscription usage is clearly low AND price is non-trivial (>$5/mo).
- "review" for borderline cases — let the user decide.
- "keep" only if explicitly worth defending; usually omit kept items.
- Never recommend cancelling an optional subscription the user used in the last 14 days.
- Keep reasons under 20 words.`;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const cors = {
      'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN || '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    };
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });

    if (url.pathname === '/verify') return handleVerify(request, env, cors);
    return handleRecommend(request, env, cors);
  },
};

// ---------- /  recommendation ----------

async function handleRecommend(request, env, cors) {
  if (request.method !== 'POST') return json({ error: 'POST only' }, 405, cors);
  if (!env.ANTHROPIC_API_KEY) return json({ error: 'Server not configured' }, 500, cors);

  let payload;
  try { payload = await request.json(); }
  catch { return json({ error: 'Bad JSON' }, 400, cors); }

  const subs = Array.isArray(payload.subscriptions) ? payload.subscriptions : null;
  if (!subs || subs.length === 0) {
    return json({ recommendations: [], summary: 'No subscriptions to analyze.' }, 200, cors);
  }
  if (subs.length > 200) return json({ error: 'Too many subscriptions' }, 400, cors);

  const clean = subs.map(s => ({
    name: String(s.name || '').slice(0, 80),
    monthlyPrice: Number(s.monthlyPrice) || 0,
    category: String(s.category || '').slice(0, 30),
    itemType: s.itemType === 'essential_bill' ? 'essential_bill' : 'optional_subscription',
    daysSinceUsed: s.daysSinceUsed == null ? null : Math.max(0, Math.floor(Number(s.daysSinceUsed))),
    useCount: Math.max(0, Math.floor(Number(s.useCount) || 0)),
  }));

  const userContent = `Here are my recurring bills and subscriptions:\n\n${JSON.stringify(clean, null, 2)}\n\nGive me savings recommendations.`;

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
    const stripped = text.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
    parsed = JSON.parse(stripped);
  } catch {
    return json({ error: 'Could not parse model output', raw: text }, 502, cors);
  }
  return json(parsed, 200, cors);
}

// ---------- /verify  receipt validation ----------
//
// To enable:
// 1. In Google Cloud Console, create a service account, grant "Service Account
//    User" and the Play Android Developer API scope.
// 2. In Play Console → Setup → API access, link the service account and grant
//    "View financial data, orders, and cancellation survey responses".
// 3. Save the JSON key file. Run from server/:
//      npx wrangler secret put GOOGLE_SERVICE_ACCOUNT_JSON
//    Paste the entire JSON contents when prompted.
// 4. Set VALIDATE_RECEIPTS_SERVERSIDE = true in the app's src/lib/config.js.
//
// Request shape: POST /verify  { productId, purchaseToken }
// Response: { valid: boolean, expiryTimeMillis?: string, autoRenewing?: boolean, reason?: string }

async function handleVerify(request, env, cors) {
  if (request.method !== 'POST') return json({ error: 'POST only' }, 405, cors);

  let body;
  try { body = await request.json(); }
  catch { return json({ error: 'Bad JSON' }, 400, cors); }

  const { productId, purchaseToken } = body || {};
  if (!productId || !purchaseToken) {
    return json({ valid: false, reason: 'Missing productId or purchaseToken' }, 400, cors);
  }

  if (!env.GOOGLE_SERVICE_ACCOUNT_JSON) {
    // Until configured, optimistically accept (matches old client-side behavior).
    return json({ valid: true, reason: 'Server validation not configured' }, 200, cors);
  }

  try {
    const accessToken = await getGoogleAccessToken(env.GOOGLE_SERVICE_ACCOUNT_JSON);
    const url = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PACKAGE_NAME}/purchases/subscriptions/${encodeURIComponent(productId)}/tokens/${encodeURIComponent(purchaseToken)}`;
    const res = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
    if (!res.ok) {
      const text = await res.text();
      return json({ valid: false, reason: `Play API ${res.status}: ${text.slice(0, 200)}` }, 200, cors);
    }
    const data = await res.json();
    const now = Date.now();
    const expiry = Number(data.expiryTimeMillis || 0);
    const valid = expiry > now;
    return json({
      valid,
      expiryTimeMillis: data.expiryTimeMillis,
      autoRenewing: data.autoRenewing,
      reason: valid ? undefined : 'Subscription expired',
    }, 200, cors);
  } catch (e) {
    return json({ valid: false, reason: e.message || 'Verification error' }, 500, cors);
  }
}

// Sign a short-lived JWT, exchange it for an OAuth access token. Cloudflare
// Workers ship WebCrypto, so we don't need node libs.
async function getGoogleAccessToken(serviceAccountJson) {
  const sa = typeof serviceAccountJson === 'string' ? JSON.parse(serviceAccountJson) : serviceAccountJson;
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: 'RS256', typ: 'JWT' };
  const payload = {
    iss: sa.client_email,
    scope: 'https://www.googleapis.com/auth/androidpublisher',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600,
  };
  const b64 = (obj) => btoa(JSON.stringify(obj)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  const unsigned = `${b64(header)}.${b64(payload)}`;

  const key = await crypto.subtle.importKey(
    'pkcs8',
    pemToArrayBuffer(sa.private_key),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(unsigned));
  const sig = btoa(String.fromCharCode(...new Uint8Array(sigBuf)))
    .replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  const jwt = `${unsigned}.${sig}`;

  const tokRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${jwt}`,
  });
  if (!tokRes.ok) throw new Error(`Token exchange failed: ${await tokRes.text()}`);
  const tok = await tokRes.json();
  return tok.access_token;
}

function pemToArrayBuffer(pem) {
  const b64 = pem.replace(/-----BEGIN [^-]+-----/, '').replace(/-----END [^-]+-----/, '').replace(/\s+/g, '');
  const bin = atob(b64);
  const buf = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
  return buf.buffer;
}

function json(body, status, headers) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', ...headers },
  });
}
