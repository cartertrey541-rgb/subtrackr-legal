// Centralized place to tweak the free/premium gating.
// If you change FREE_LIMIT, every check below moves with it.

export const FREE_LIMIT = 5;

export function isOverFreeLimit(subs, settings) {
  return !settings.premium && subs.length >= FREE_LIMIT;
}

export function freeSlotsRemaining(subs, settings) {
  if (settings.premium) return Infinity;
  return Math.max(0, FREE_LIMIT - subs.length);
}
