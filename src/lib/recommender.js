// Rule-based recommender that flags subscriptions worth canceling.
// Designed as a drop-in: future versions can call an LLM with the same
// inputs and return the same { subId, reason, severity, savings } shape.

import { monthlyEquivalent } from './subscription';

const MS_PER_DAY = 1000 * 60 * 60 * 24;

export function recommend({ subs, usage }) {
  const recs = [];
  const now = Date.now();

  for (const sub of subs) {
    if (!sub.active) continue;
    const monthly = monthlyEquivalent(sub);
    const useCount = usage[sub.id] || 0;
    const lastUsedIso = usage[`${sub.id}.lastUsed`];
    const daysSinceUse = lastUsedIso
      ? Math.floor((now - new Date(lastUsedIso).getTime()) / MS_PER_DAY)
      : null;

    const reasons = [];
    let severity = 0;

    if (daysSinceUse === null) {
      reasons.push("you've never logged using this");
      severity += 2;
    } else if (daysSinceUse > 60) {
      reasons.push(`last used ${daysSinceUse} days ago`);
      severity += 2;
    } else if (daysSinceUse > 30) {
      reasons.push(`last used ${daysSinceUse} days ago`);
      severity += 1;
    }

    if (monthly > 20) {
      reasons.push(`costs ${monthly.toFixed(2)}/mo — above your average`);
      severity += 1;
    }

    if (useCount > 0 && useCount < 2 && monthly > 8) {
      reasons.push('low usage frequency for the price');
      severity += 1;
    }

    if (severity >= 2) {
      recs.push({
        subId: sub.id,
        name: sub.name,
        reason: reasons.join(' · '),
        severity, // 2 = consider, 3+ = strong
        monthlySavings: monthly,
        yearlySavings: monthly * 12,
      });
    }
  }

  return recs.sort((a, b) => b.severity - a.severity || b.monthlySavings - a.monthlySavings);
}
