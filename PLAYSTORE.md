# Publishing SubTrackr to the Google Play Store

Step-by-step. Plan for ~1 week from first build to "Live" because of Google's review queues for new developer accounts.

## 1. One-time accounts & cost

- **Google Play Developer account** — one-time $25 fee at https://play.google.com/console/signup. Requires ID verification (can take 1–3 days).
- **Expo account** — free at https://expo.dev/signup.
- (Optional) **Google Cloud service account** for automated submission (`eas.json` references this as `play-service-account.json`). Setup: https://github.com/expo/fyi/blob/main/creating-google-service-account.md

## 2. Install the build CLI

```bash
npm install -g eas-cli
eas login
cd C:\AI_Workspace\Subscription_Tracker
eas build:configure
```

This will write an EAS project ID into `app.json` — replace the `REPLACE_WITH_EAS_PROJECT_ID` placeholder.

## 3. Create your launcher icon and splash

Place these in `assets/`:

- `icon.png` — 1024×1024, no alpha
- `adaptive-icon.png` — 1024×1024 with the logo inside the centered 512px safe area
- `splash.png` — at least 1242×2436
- `notification-icon.png` — 96×96 monochrome (white on transparent)

A quick way to generate them: https://easyappicon.com or Figma export.

## 4. Run a test build (APK, sideloadable)

```bash
eas build -p android --profile preview
```

EAS will produce an `.apk` you can install on your own phone (`adb install ...` or just download the link on the device). Verify everything works: add/edit subs, get a renewal notification, toggle premium, etc.

## 5. Run a production build (AAB, for the Play Store)

```bash
eas build -p android --profile production
```

This produces an `.aab` (Android App Bundle), which is what Google requires for new apps.

## 6. Set up the Play Console listing

In https://play.google.com/console:

1. **Create app** → name "SubTrackr", default language, app or game = App, free or paid.
2. **App content** — complete every section in the left sidebar:
   - Privacy policy URL (required even for local-only apps that send notifications — host a simple one on GitHub Pages or Notion).
   - App access (no login needed → tick that box).
   - Ads (none).
   - Content rating (fill the questionnaire — should come out as "Everyone").
   - Target audience (13+ is fine; under-13 triggers a lot more compliance).
   - Data safety form — declare: no data collected, no data shared, data stored on device only.
   - Government apps, financial features → no.
3. **Store listing**:
   - Short description (≤80 chars): "Track every subscription, never get surprised by a renewal."
   - Full description (≤4000 chars): pull from `README.md`.
   - App icon (512×512 PNG).
   - Feature graphic (1024×500 PNG).
   - At least 2 phone screenshots (1080×1920 or larger).
4. **Pricing & distribution** — free, select countries.

## 7. Upload the AAB

- Go to **Production → Create new release** (or start with **Internal testing** — recommended for your first upload).
- Upload the `.aab` from step 5.
- Fill release notes ("Initial release.")
- Save → Review → Roll out.

Google's review for a brand-new developer account typically takes 3–7 days. Updates after that are usually reviewed in hours.

## 8. After approval

- Iterate: bump `versionCode` in `app.json` for every new upload, then `eas build` + `eas submit` again.
- Monitor the **Vitals** and **Crashes** sections of Play Console.
- When you're ready to charge for premium, integrate `react-native-iap` (Play Billing) and add a managed subscription product in Play Console → Monetize → Subscriptions.

## Common rejection causes to avoid

- Missing privacy policy URL.
- Notification permission requested without a clear in-app prompt explaining why (we do prompt on first launch via `ensurePermissions`).
- "Broken experience" — make sure the app doesn't crash on a fresh install with zero subscriptions.
- Misleading screenshots — only show real UI, no mockups.
