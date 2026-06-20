// Thin wrapper around @sentry/react-native. Safe to call captureException
// even when DSN is not configured — it just no-ops.

import * as Sentry from '@sentry/react-native';
import { SENTRY_DSN } from './config';

let initialized = false;

export function initSentry() {
  if (initialized) return;
  if (!SENTRY_DSN) return; // gracefully no-op in dev
  Sentry.init({
    dsn: SENTRY_DSN,
    tracesSampleRate: 0.1,           // light perf sampling
    enableAutoSessionTracking: true,
    // Keep PII out of crash reports — SubTrackr's privacy posture matters.
    sendDefaultPii: false,
  });
  initialized = true;
}

export function captureException(error, context) {
  if (!initialized) return;
  try {
    Sentry.captureException(error, context ? { extra: context } : undefined);
  } catch {}
}

export function captureMessage(message, level = 'info') {
  if (!initialized) return;
  try {
    Sentry.captureMessage(message, level);
  } catch {}
}

export const ErrorBoundary = Sentry.ErrorBoundary;
