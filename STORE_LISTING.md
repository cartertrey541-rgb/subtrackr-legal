# Play Store Listing — SubTrackr

Copy-paste each section straight into Play Console.

---

## App name (max 30 chars)

**SubTrackr — Bill & Subscription Tracker**

(42 chars — over the 30-char limit; trim to fit: `SubTrackr: Subscription Tracker` at 31 chars, or `SubTrackr — Sub & Bill Tracker` at 30 chars exactly.)

---

## Short description (max 80 chars)

**Track every bill & subscription. AI spots ones you can cancel. Free.**

(72 chars. Backup: `Stop overpaying — track all your recurring bills and get AI savings tips.`)

---

## Full description (max 4000 chars)

**SubTrackr is the simplest way to see what you're actually spending on recurring bills and subscriptions — and find ones worth cancelling. Powered by AI, priced below the leaders.**

Most people have 8–15 subscriptions and recurring bills and have no idea what they all add up to. SubTrackr fixes that in two taps.

**What you get, free:**
• Track up to 5 bills or subscriptions (Netflix, rent, insurance — whatever)
• See total monthly and yearly spend at a glance
• Renewal reminders so you're never surprised by a charge
• Quick-add for 25+ popular services so you don't have to type
• Category breakdowns and upcoming renewal list
• Works fully offline — your data stays on your device

**Premium ($3.99/month or $24.99/year):**
• Unlimited subscription tracking
• AI-powered savings recommendations — Claude flags optional subscriptions to cancel and bills to review
• Advanced category breakdowns and spend insights
• Priority email support
• Coming soon: CSV import, cloud sync, exports

**Why SubTrackr is different:**

Other trackers either bury everything behind a paywall or harvest your bank account data. SubTrackr keeps your data local on your device, doesn't connect to your bank, and uses AI only when you ask it to (clearly disclosed, opt-in).

**Privacy first:**
• No account required
• No bank connections
• No ads, no data sold to advertisers
• Premium AI features send only bill/subscription names, prices, categories, and usage frequency (not your name, email, or device ID) to Anthropic's Claude API for analysis — never used for training

**Built for people who hate getting nickel-and-dimed.**

Stop paying $14 every month for a streaming service you forgot you had. Stop auto-renewing insurance you can get cheaper. Stop losing track of what hits your account every month. SubTrackr makes the invisible costs visible — subscriptions, bills, all of it.

Questions? cartertrey541@gmail.com

---

## What's new (release notes, max 500 chars)

**v0.2.0 — Bills, better pricing, sharper AI**

• Track more than just subscriptions — new categories: Insurance, Rent, Loan, Phone, and Internet
• Premium yearly plan dropped to $24.99/year (was $29.99) — now 48% cheaper than monthly
• AI savings estimate on the Insights screen now reflects the new pricing
• Minor copy improvements throughout

Found a bug or have feedback? Email cartertrey541@gmail.com — closed testers get a free Premium upgrade for life as a thank-you.

---

## Categorization

- **Category:** Finance
- **Tags:** Budget, Personal Finance, Subscription Management

**Note:** Some founders pick "Productivity" instead of Finance to avoid Finance category's stricter Play Console review (no bank linking = generally fine, but Finance gets scrutinized harder). Up to you. Finance is more accurate.

---

## Contact details

- **Website:** *(leave blank)*
- **Email:** cartertrey541@gmail.com
- **Phone:** *(optional, leave blank)*
- **Privacy policy URL:** https://<your-username>.github.io/subtrackr/PRIVACY_POLICY  *(see below)*

---

## Privacy Policy URL — quick hosting via GitHub Pages

1. Create a new public repo on GitHub called `subtrackr-legal`
2. Upload `legal/PRIVACY_POLICY.md` and `legal/TERMS_OF_SERVICE.md` to it
3. Settings → Pages → Source: `main` branch, `/` folder → Save
4. Your URLs will be:
   - `https://<your-username>.github.io/subtrackr-legal/PRIVACY_POLICY`
   - `https://<your-username>.github.io/subtrackr-legal/TERMS_OF_SERVICE`

Total time: ~5 min. Tell Play Console the privacy URL.

---

## Data safety form answers (Play Console)

This is the section that trips most new apps up. Here's how to answer:

**Does your app collect or share any of the required user data types?**
→ **Yes** (because of the AI feature)

**Data collected:**
- App activity → Other actions (bill/subscription names, prices, categories, usage frequency) — *required for premium AI recommendations*

**Data shared with third parties:**
- App activity → Other actions → Shared with Anthropic for AI processing

**Is all of the user data collected by your app encrypted in transit?**
→ **Yes**

**Do you provide a way for users to request that their data is deleted?**
→ **Yes** (uninstalling the app deletes all local data; AI calls aren't retained server-side beyond Anthropic's standard 30-day window)

---

## Content rating questionnaire

Answer **No** to every question. Final rating will come back as "Everyone" / IARC PEGI 3.

---

## Target audience and content

- **Target age groups:** 18 and over (simplest path — adding under-18 triggers additional COPPA-style compliance work)
- **Appeals to children:** No

---

## Tester emails for closed testing

Create a Google Group or just paste a comma-separated list. Need at least one tester (yourself counts). I'd suggest:

- Your own gmail
- 3–5 friends/family who'd actually use it
- Anyone you'd want a first-day review from

Each tester gets an opt-in link they tap once, then they can install from the Play Store like a normal user.
