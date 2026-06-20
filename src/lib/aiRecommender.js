// Calls the Cloudflare Worker, which proxies to Anthropic's Claude API.
// Returns { recommendations: [{name, action, reason, monthlySavings, confidence}], summary }
// or throws on failure — caller should fall back to rule-based recommender.

import { API_URL } from './config';
import { isEssentialBillCategory, monthlyEquivalent } from './subscription';

const MS_PER_DAY = 1000 * 60 * 60 * 24;

function buildPayload(subs, usage) {
  const now = Date.now();
  return {
    subscriptions: subs
      .filter(s => s.active)
      .map(s => {
        const lastUsedIso = usage[`${s.id}.lastUsed`];
        const daysSinceUsed = lastUsedIso
          ? Math.floor((now - new Date(lastUsedIso).getTime()) / MS_PER_DAY)
          : null;
        return {
          name: s.name,
          monthlyPrice: Number(monthlyEquivalent(s).toFixed(2)),
          category: s.category,
          itemType: isEssentialBillCategory(s.category) ? 'essential_bill' : 'optional_subscription',
          daysSinceUsed,
          useCount: usage[s.id] || 0,
        };
      }),
  };
}

export async function fetchAIRecommendations({ subs, usage, signal }) {
  const payload = buildPayload(subs, usage);
  if (payload.subscriptions.length === 0) {
    return { recommendations: [], summary: 'No subscriptions to analyze yet.' };
  }

  const res = await fetch(API_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
    signal,
  });

  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(`API ${res.status}: ${txt.slice(0, 200)}`);
  }

  const data = await res.json();
  // Filter out "keep" entries so the UI only shows actionable items.
  const recs = (data.recommendations || []).filter(r => r.action !== 'keep');
  return { recommendations: recs, summary: data.summary || '' };
}
