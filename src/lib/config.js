// App-wide config. Change API_URL if you redeploy the Worker to a new subdomain.

export const API_URL = 'https://subtrackr-api.ridgerunnergames.workers.dev';

// Sentry DSN — get one free at https://sentry.io → create project "SubTrackr" → Settings → Client Keys.
// Leave as null to disable crash reporting in dev. The app handles null gracefully.
export const SENTRY_DSN = null; // 'https://YOUR-KEY@oXXXXXX.ingest.us.sentry.io/PROJECT_ID'

// Server-side receipt validation (optional but recommended once revenue is real).
// Set to true once the Worker has a Google Service Account configured.
export const VALIDATE_RECEIPTS_SERVERSIDE = false;
