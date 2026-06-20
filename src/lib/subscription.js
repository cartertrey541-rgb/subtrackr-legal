// Subscription model + recurrence math.

export const CYCLES = ['weekly', 'monthly', 'quarterly', 'yearly'];
export const CATEGORIES = [
  'Streaming', 'Music', 'Software', 'News', 'Fitness',
  'Cloud', 'Gaming', 'Utility', 'Education',
  'Insurance', 'Rent', 'Loan', 'Phone', 'Internet', 'Other',
];

export const ESSENTIAL_BILL_CATEGORIES = [
  'Insurance', 'Rent', 'Loan', 'Phone', 'Internet', 'Utility',
];

export function isEssentialBillCategory(category) {
  return ESSENTIAL_BILL_CATEGORIES.includes(category);
}

export function makeSubscription({ name, price, cycle, category, nextDue, notes }) {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: name.trim(),
    price: Number(price),
    cycle, // weekly | monthly | quarterly | yearly
    category: category || 'Other',
    nextDue: nextDue || addCycle(new Date().toISOString(), cycle),
    notes: notes || '',
    createdAt: new Date().toISOString(),
    active: true,
  };
}

export function addCycle(isoDate, cycle) {
  const d = new Date(isoDate);
  switch (cycle) {
    case 'weekly': d.setDate(d.getDate() + 7); break;
    case 'monthly': d.setMonth(d.getMonth() + 1); break;
    case 'quarterly': d.setMonth(d.getMonth() + 3); break;
    case 'yearly': d.setFullYear(d.getFullYear() + 1); break;
    default: d.setMonth(d.getMonth() + 1);
  }
  return d.toISOString();
}

// Normalize all prices to monthly for comparison.
export function monthlyEquivalent(sub) {
  switch (sub.cycle) {
    case 'weekly': return sub.price * 4.345;
    case 'monthly': return sub.price;
    case 'quarterly': return sub.price / 3;
    case 'yearly': return sub.price / 12;
    default: return sub.price;
  }
}

export function totalMonthly(subs) {
  return subs.filter(s => s.active).reduce((sum, s) => sum + monthlyEquivalent(s), 0);
}

export function totalYearly(subs) {
  return totalMonthly(subs) * 12;
}

export function daysUntil(iso) {
  const ms = new Date(iso).getTime() - Date.now();
  return Math.ceil(ms / (1000 * 60 * 60 * 24));
}

export function groupByCategory(subs) {
  const out = {};
  subs.filter(s => s.active).forEach(s => {
    out[s.category] = (out[s.category] || 0) + monthlyEquivalent(s);
  });
  return out;
}

export function formatMoney(n, currency = 'USD') {
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(n);
  } catch {
    return `$${n.toFixed(2)}`;
  }
}
