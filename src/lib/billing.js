// Thin wrapper around expo-iap (Expo's modern in-app purchase library,
// successor to react-native-iap). Designed so the rest of the app never
// imports expo-iap directly — only this module does.

import { Platform } from 'react-native';
import * as IAP from 'expo-iap';
import { API_URL, VALIDATE_RECEIPTS_SERVERSIDE } from './config';

export const SKUS = {
  monthly: 'subtrackr_premium_monthly',
  yearly:  'subtrackr_premium_yearly',
};

export const ALL_SKUS = [SKUS.monthly, SKUS.yearly];

/**
 * Verify a Play purchase token server-side. Returns { valid, reason }.
 * Currently optimistic — if the flag is off OR the Worker isn't configured
 * for it, returns valid=true so we don't break existing users. Flip the
 * flag in config.js once the Worker has GOOGLE_SERVICE_ACCOUNT_JSON.
 */
export async function verifyPurchase({ productId, purchaseToken }) {
  if (!VALIDATE_RECEIPTS_SERVERSIDE) return { valid: true, reason: 'flag off' };
  if (!purchaseToken) return { valid: false, reason: 'missing token' };
  try {
    const res = await fetch(`${API_URL}/verify`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ productId, purchaseToken }),
    });
    if (!res.ok) return { valid: false, reason: `HTTP ${res.status}` };
    return await res.json();
  } catch (e) {
    return { valid: false, reason: e.message || 'network' };
  }
}

let initialized = false;
let purchaseUpdateSub = null;
let purchaseErrorSub = null;

/** Initialize the connection to Play Billing. Idempotent. */
export async function initBilling() {
  if (initialized) return true;
  if (Platform.OS !== 'android') return false; // iOS not configured yet
  try {
    await IAP.initConnection();
    initialized = true;
    return true;
  } catch (e) {
    console.warn('initBilling failed', e);
    return false;
  }
}

/** Stop listening and close the connection. Call on app shutdown. */
export async function endBilling() {
  try {
    if (purchaseUpdateSub) { purchaseUpdateSub.remove?.(); purchaseUpdateSub = null; }
    if (purchaseErrorSub)  { purchaseErrorSub.remove?.();  purchaseErrorSub = null; }
    if (initialized) {
      await IAP.endConnection();
      initialized = false;
    }
  } catch (e) {
    console.warn('endBilling failed', e);
  }
}

/**
 * Fetch live subscription product info from Play (price, title, etc.).
 * Returns an array — each item has productId, subscriptionOfferDetails
 * (Android), title, description.
 */
export async function fetchSubscriptions() {
  if (!initialized) await initBilling();
  try {
    return await IAP.fetchProducts({ skus: ALL_SKUS, type: 'subs' });
  } catch (e) {
    console.warn('fetchSubscriptions failed', e);
    return [];
  }
}

/**
 * Kick off a subscription purchase. Returns a Promise that resolves once
 * Play's billing UI is dismissed — the actual purchase event arrives via
 * the listener (see attachPurchaseListeners). Caller should setup the
 * listener before calling this.
 */
export async function purchaseSubscription(sku, offerToken) {
  if (!initialized) await initBilling();
  return IAP.requestPurchase({
    request: {
      android: {
        skus: [sku],
        ...(offerToken ? { subscriptionOffers: [{ sku, offerToken }] } : {}),
      },
    },
    type: 'subs',
  });
}

/**
 * Helper: from a product object returned by fetchSubscriptions,
 * pull out the first offer token + a human-readable price.
 */
export function readSubscriptionDetails(product) {
  // Android shape — Google Play Billing v7+
  const offer =
    product?.subscriptionOfferDetailsAndroid?.[0] ||
    product?.subscriptionOfferDetails?.[0];
  const phase =
    offer?.pricingPhases?.pricingPhaseList?.[0] ||
    offer?.pricingPhases?.[0];
  return {
    productId: product?.productId || product?.id,
    title: product?.title || product?.name || '',
    description: product?.description || '',
    offerToken: offer?.offerToken,
    priceFormatted:
      phase?.formattedPrice ||
      product?.displayPrice ||
      product?.localizedPrice ||
      '',
    priceMicros: Number(phase?.priceAmountMicros || 0),
    billingPeriod: phase?.billingPeriod || '', // P1M, P1Y
    currency:
      phase?.priceCurrencyCode || product?.currency || 'USD',
  };
}

/**
 * Restore: fetch the user's available purchases. If any active subscription
 * exists, the caller should mark the user as premium.
 */
export async function getActivePurchases() {
  if (!initialized) await initBilling();
  try {
    const purchases = await IAP.getAvailablePurchases();
    return purchases.filter(p => ALL_SKUS.includes(p.productId || p.id));
  } catch (e) {
    console.warn('getActivePurchases failed', e);
    return [];
  }
}

/**
 * Acknowledge a completed purchase so Google doesn't refund it after 3 days.
 * Must be called after every purchase event.
 */
export async function finishPurchase(purchase) {
  try {
    await IAP.finishTransaction({ purchase, isConsumable: false });
  } catch (e) {
    console.warn('finishPurchase failed', e);
  }
}

/**
 * Attach listeners for purchase events. Returns a cleanup function.
 * onPurchase is called with the raw purchase object — caller should
 * call finishPurchase(purchase) once it's saved.
 */
export function attachPurchaseListeners({ onPurchase, onError }) {
  purchaseUpdateSub = IAP.purchaseUpdatedListener(async (purchase) => {
    try {
      await onPurchase?.(purchase);
    } catch (e) {
      console.warn('onPurchase handler failed', e);
    }
  });
  purchaseErrorSub = IAP.purchaseErrorListener((err) => {
    onError?.(err);
  });
  return () => {
    if (purchaseUpdateSub) { purchaseUpdateSub.remove?.(); purchaseUpdateSub = null; }
    if (purchaseErrorSub)  { purchaseErrorSub.remove?.();  purchaseErrorSub = null; }
  };
}
