// Rule-based recommender that flags subscriptions worth canceling or bills worth reviewing.
// Designed as a drop-in fallback when the AI service is unavailable.

import { isEssentialBillCategory, monthlyEquivalent } from './subscription';

const MS_PER_DAY = 1000 * 60 * 60 * 24;

export function recommend({ subs, usage }) {
  const recs = [];
  const now = Date.now();

  for (const sub of subs) {
    if (!sub.active) continue;
    const monthly = monthlyEquivalent(sub);
    const isEssentialBill = isEssentialBillCategory(sub.category);
    const useCount = usage[sub.id] || 0;
    const lastUsedIso = usage[`${sub.id}.lastUsed`];
    const daysSinceUse = lastUsedIso
      ? Math.floor((now - new Date(lastUsedIso).getTime()) / MS_PER_DAY)
      : null;

    const reasons = [];
    let severity = 0;

    if (isEssentialBill) {
      if (monthly > 75) {
        reasons.push('compare plans or providers before the next bill');
        severity += 2;
      }
      if (monthly > 150) {
        reasons.push(`costs ${monthly.toFixed(2)}/mo`);
        severity += 1;
      }
    } else if (daysSinceUse === null) {
      reasons.push("you've never logged using this");
      severity += 2;
    } else if (daysSinceUse > 60) {
      reasons.push(`last used ${daysSinceUse} days ago`);
      severity += 2;
    } else if (daysSinceUse > 30) {
      reasons.push(`last used ${daysSinceUse} days ago`);
      severity += 1;
    }

    if (!isEssentialBill && monthly > 20) {
      reasons.push(`costs ${monthly.toFixed(2)}/mo - above your average`);
      severity += 1;
    }

    if (!isEssentialBill && useCount > 0 && useCount < 2 && monthly > 8) {
      reasons.push('low usage frequency for the price');
      severity += 1;
    }

    if (severity >= 2) {
      const monthlySavings = isEssentialBill
        ? Math.min(monthly * 0.15, 30)
        : monthly;

      recs.push({
        subId: sub.id,
        name: sub.name,
        reason: reasons.join(' - '),
        action: isEssentialBill ? 'review' : undefined,
        severity, // 2 = consider, 3+ = strong
        monthlySavings,
        yearlySavings: monthlySavings * 12,
      });
    }
  }

  return recs.sort((a, b) => b.severity - a.severity || b.monthlySavings - a.monthlySavings);
}
