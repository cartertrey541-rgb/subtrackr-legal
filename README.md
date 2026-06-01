# SubTrackr

A local-first subscription tracker for Android (and iOS). Built with Expo + React Native so a single JS codebase ships to the Google Play Store.

## Features

- Add / edit / delete subscriptions (name, price, billing cycle, category, next-due date, notes)
- Recurring cycles: weekly, monthly, quarterly, yearly — auto-advance via "Mark renewed"
- Push notifications N days before each renewal (configurable lead time)
- Dashboard: total monthly + yearly spend, upcoming renewals, top categories
- Insights screen (premium): rule-based cancellation recommender that flags subs you don't use or that are overpriced for your usage
- Freemium gating: premium toggle in Settings (no payment processing wired yet — see roadmap)
- Local-only storage (AsyncStorage). No backend required.

## Run locally

```bash
npm install
npx expo start
```

Press `a` for Android emulator, `i` for iOS simulator, or scan the QR code with the Expo Go app on your phone.

## Build for the Play Store

Follow `PLAYSTORE.md` for the full submission walkthrough. TL;DR:

```bash
npm install -g eas-cli
eas login
eas build:configure
eas build -p android --profile production   # produces an .aab
eas submit -p android                        # uploads to Play Console
```

## Project layout

```
App.js                  # Navigation + providers
app.json                # Expo config (icon, splash, Android package, permissions)
eas.json                # EAS build/submit profiles
src/
  lib/
    storage.js          # AsyncStorage I/O
    subscription.js     # Model, recurrence math, totals
    notify.js           # expo-notifications wrapper
    recommender.js      # Rule-based cancel recommender (swap for LLM later)
    store.js            # React context store
  components/
    ui.js               # Shared Card / Btn / Pill primitives + theme
  screens/
    Dashboard.js
    SubList.js
    AddEdit.js
    Insights.js
    Settings.js
```

## Roadmap

- Wire `react-native-iap` for Play Billing (premium subscription)
- Replace rule-based recommender with on-device LLM or hosted Claude call
- Optional cloud sync (Firebase or Supabase) behind premium
- CSV import (parse credit card statements to seed subscriptions)
- Widgets and watch complications

## Assets you still need to create

- `assets/icon.png` (1024×1024)
- `assets/adaptive-icon.png` (1024×1024 with safe area)
- `assets/splash.png` (1242×2436 or similar)
- `assets/notification-icon.png` (96×96, monochrome white on transparent)

Drop them into `assets/` before running `eas build`.
