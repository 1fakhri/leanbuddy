# LeanBuddy Phase 0 — Credentials Checklist

**Last updated:** 2026-04-23
**Phase 0 status:** 23/24 tasks complete. Only Task 23 (E2E smoke test on real devices) remains.
**Spec ref:** [`docs/superpowers/specs/2026-04-20-leanbuddy-design.md`](superpowers/specs/2026-04-20-leanbuddy-design.md)
**Plan ref:** [`docs/superpowers/plans/2026-04-20-phase-0-foundation.md`](superpowers/plans/2026-04-20-phase-0-foundation.md)
**Step-by-step setup guides per platform:** [`docs/setup/`](setup/README.md) (one .md per platform — Apple, Google, Sentry, PostHog, EAS, GitHub, RevenueCat)

This is the running checklist of every external credential needed to finish Phase 0 (Task 23 smoke test) and run real auth flows. Tick boxes as you provision each one. **Never commit any of these values** — `.env.local`, `apps/mobile/.env`, and `supabase/.env.local` are all gitignored.

---

## ✅ Already done

- [x] **Supabase cloud project** created
- [x] `SUPABASE_PROJECT_REF` — in `/.env.local`
- [x] `SUPABASE_DB_PASSWORD` — in `/.env.local`
- [x] `SUPABASE_ACCESS_TOKEN` — in `/.env.local`
- [x] `EXPO_PUBLIC_SUPABASE_URL` — in `/.env.local` AND `apps/mobile/.env` (bare project URL, no `/rest/v1/` suffix)
- [x] `EXPO_PUBLIC_SUPABASE_ANON_KEY` — in `/.env.local` AND `apps/mobile/.env`
- [x] **Remote schema deployed** — `supabase link` + `supabase db push` ran successfully; 20 tables + 3 cron jobs verified live
- [x] **`config.toml` PG version** updated 15 → 17 to match remote (commit `1fc0575`)

---

## 🔑 Priority 1 — Auth providers (unlocks Apple + Google sign-in)

These two unblock the mobile app's sign-in flow end-to-end. Both providers configured in the Supabase dashboard at https://supabase.com/dashboard/project/&lt;ref&gt;/auth/providers

### Apple Sign-In

- [ ] **Apple Developer Program membership** ($99/yr) — https://developer.apple.com
- [ ] Create **App ID** with Sign In with Apple capability — bundle id matches `app.leanbuddy.mobile` (already in `app.config.ts`)
- [ ] Create **Services ID** — suggested identifier `app.leanbuddy.signin` (separate from the App ID)
  - Configure with Domain: `<YOUR_PROJECT_REF>.supabase.co`
  - Return URL: `https://<YOUR_PROJECT_REF>.supabase.co/auth/v1/callback`
- [ ] Create **signing Key (.p8)** with Sign In with Apple enabled — download exactly once
- [ ] Note your **Team ID** + **Key ID** (visible in Apple Dev Portal)
- [ ] Generate a JWT from the .p8 + Team ID + Key ID + Services ID using e.g. https://github.com/dx-tooling/sign-in-with-apple-jwt-generator (or any equivalent)

**Where the values go:**
- Supabase dashboard → Auth → Providers → Apple:
  - **Client IDs:** comma-separated list: `app.leanbuddy.mobile,app.leanbuddy.signin`
  - **Secret Key (for OAuth):** the JWT generated above
- (Optional, only for local OAuth testing) `supabase/.env.local`:
  ```
  SUPABASE_AUTH_EXTERNAL_APPLE_CLIENT_ID=app.leanbuddy.signin
  SUPABASE_AUTH_EXTERNAL_APPLE_SECRET=<the JWT>
  ```

**Common gotcha:** "invalid_client" on first sign-in attempt usually means the Services ID isn't included in the Client IDs list, or the Return URL on the Services ID is wrong.

### Google Sign-In

- [ ] **Google Cloud Console** project created — https://console.cloud.google.com
- [ ] Enable **Google Sign-In API** (or "Google Identity Services")
- [ ] Create **OAuth Web Client** (used by Supabase callback)
  - Authorized redirect URI: `https://<YOUR_PROJECT_REF>.supabase.co/auth/v1/callback`
  - Capture **Client ID** + **Client Secret**
- [ ] Create **OAuth iOS Client** (used by mobile app native flow)
  - Bundle ID: `app.leanbuddy.mobile`
  - Capture **Client ID** + the **reverse-DNS URL scheme** (Google shows it; format: `com.googleusercontent.apps.<numeric-id>`)
- [ ] Create **OAuth Android Client**
  - Package name: `app.leanbuddy.mobile`
  - SHA-1 fingerprint: get via `pnpm exec eas credentials --platform android` after EAS is set up (Priority 3)

**Where the values go:**
- Supabase dashboard → Auth → Providers → Google:
  - **Client ID:** the Web Client ID
  - **Client Secret:** the Web Client Secret
- `apps/mobile/.env`:
  ```
  EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=<Web Client ID>
  EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID=<iOS Client ID>
  ```
- `apps/mobile/app.config.ts` — replace `PLACEHOLDER` in `iosUrlScheme: 'com.googleusercontent.apps.PLACEHOLDER'` with the reverse-DNS form of the iOS Client ID
- (Optional, only for local OAuth testing) `supabase/.env.local`:
  ```
  SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID=<Web Client ID>
  SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET=<Web Client Secret>
  ```

---

## 📊 Priority 2 — Monitoring (free tiers)

Both products are free at Phase 0 volume. With keys unset, the wrappers no-op gracefully — the app still runs.

### Sentry

- [ ] Create account at https://sentry.io
- [ ] Create **React Native project** in Sentry → copy the DSN
- [ ] Put in `apps/mobile/.env`:
  ```
  EXPO_PUBLIC_SENTRY_DSN=<your DSN>
  ```

**Optional Phase 1+ hardening for native crash symbolication:** add `'@sentry/react-native/expo'` to `plugins` array in `app.config.ts`, plus `SENTRY_AUTH_TOKEN` to EAS secrets for source-map upload.

### PostHog

- [ ] Create account at https://us.posthog.com (or EU host if applicable)
- [ ] Create project → copy the **Project API Key** (starts with `phc_`)
- [ ] Put in `apps/mobile/.env`:
  ```
  EXPO_PUBLIC_POSTHOG_KEY=<your project key>
  EXPO_PUBLIC_POSTHOG_HOST=https://us.i.posthog.com   # or EU host
  ```

---

## 🚀 Priority 3 — Build + CI infrastructure

These unlock the dev-build workflow needed for Task 23 smoke testing.

### EAS / Expo

- [ ] Create account at https://expo.dev (free for our usage)
- [ ] From local machine, log in: `pnpm exec eas login`
- [ ] Initialize the project (creates EAS project record): `cd apps/mobile && pnpm exec eas init`
  - This auto-fills `extra.eas.projectId` in `app.config.ts`, replacing `PLACEHOLDER_AT_EAS_INIT`
- [ ] Generate an Expo access token at https://expo.dev/accounts/&lt;you&gt;/settings/access-tokens
- [ ] Add as **GitHub repo secret** named `EXPO_TOKEN` (used by `.github/workflows/eas-preview.yml`)

### GitHub repository

- [ ] Push the local `master` branch to a private GitHub repo (`leanbuddy`)
- [ ] In repo Settings → Secrets and variables → Actions, add these secrets:
  - [ ] `EXPO_TOKEN` (from above)
  - [ ] `SUPABASE_ACCESS_TOKEN` — same value as in `/.env.local`
  - [ ] `SUPABASE_PROJECT_REF` — same as in `/.env.local`
  - [ ] `SUPABASE_DB_PASSWORD` — same as in `/.env.local`
- [ ] First push will trigger the CI workflow (lint + typecheck + test) — should pass
- [ ] First PR with mobile/shared changes will trigger EAS preview build

### App Store accounts (only for store submission, not for Task 23 dev builds)

- [ ] **Google Play Console** ($25 one-time) — https://play.google.com/console — needed for Play Store + Android signing key management
  - (Note: Apple Developer Program already covers iOS App Store)

---

## 💎 Priority 4 — Phase 4 only (skip for Phase 0)

### RevenueCat

The SDK is installed but not initialized. Wire-up happens in Phase 4.

- [ ] Create project at https://app.revenuecat.com (when you start Phase 4)
- [ ] Capture iOS + Android API keys
- [ ] Put in `apps/mobile/.env`:
  ```
  EXPO_PUBLIC_REVENUECAT_IOS_KEY=<iOS key>
  EXPO_PUBLIC_REVENUECAT_ANDROID_KEY=<Android key>
  ```

---

## 📱 Priority 5 — Devices for Task 23 smoke test

Apple Sign-In **cannot** be tested on iOS Simulator (it requires a real Apple ID on a real device).

- [ ] Real **iPhone 12+ on iOS 16+** signed in with an Apple ID
- [ ] Real **Pixel 6a+ on Android 13+** with Google Play Services (or any modern Android emulator with Play Services for Google sign-in testing)

---

## ▶️ Order to provision (recommended)

1. **EAS account** + `EXPO_TOKEN` (Priority 3) — needed to build the dev clients you'll smoke-test on
2. **Sentry + PostHog** (Priority 2) — quick, just create projects, copy keys
3. **Apple Dev Program membership + Services ID + .p8 key** (Priority 1 Apple) — slowest because Apple's review of the membership can take 24-48h
4. **Google Cloud OAuth clients** (Priority 1 Google) — Web/iOS first, Android after EAS is set up (needs SHA-1 from EAS credentials)
5. **GitHub repo + secrets** (Priority 3) — once everything else is in place
6. **Run Task 23 smoke test** — full E2E verification on real devices

Each chunk you complete unlocks running its corresponding workflow without touching code — the wrapper functions all read from env vars and gracefully no-op when unset.

---

## 🛡️ Anti-patterns / things to avoid

- ❌ **Don't** copy the Supabase URL with `/rest/v1/` suffix. Always use the bare project URL `https://<ref>.supabase.co`. (We already hit + fixed this once.)
- ❌ **Don't** commit any `.env*` file (gitignored, but verify before `git add -A`)
- ❌ **Don't** run `npx @sentry/wizard` — it rewrites `app.config.ts` and may drop our plugin entries. We installed Sentry manually for this reason.
- ❌ **Don't** put backend Supabase auth secrets in `apps/mobile/.env` (they're meaningless there). Backend secrets go in either the Supabase dashboard or `supabase/.env.local`.
- ❌ **Don't** leave the `PLACEHOLDER` value in `iosUrlScheme` once you have the real iOS Client ID — the OAuth callback will silently fail.
- ❌ **Don't** ship to production with `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` empty — `signInWithGoogle()` will throw a clear error early but only after install.

---

## 📍 Where every secret lives (cheat sheet)

| Secret | `/.env.local` | `apps/mobile/.env` | `supabase/.env.local` | Supabase dashboard | GitHub secret |
|---|---|---|---|---|---|
| `SUPABASE_PROJECT_REF` | ✅ | — | — | — | ✅ |
| `SUPABASE_DB_PASSWORD` | ✅ | — | — | — | ✅ |
| `SUPABASE_ACCESS_TOKEN` | ✅ | — | — | — | ✅ |
| `EXPO_PUBLIC_SUPABASE_URL` | ✅ | ✅ | — | — | — |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | ✅ | ✅ | — | — | — |
| Apple Services ID | — | — | optional | ✅ | — |
| Apple .p8 → JWT secret | — | — | optional | ✅ | — |
| Google Web Client ID + Secret | — | — | optional | ✅ | — |
| Google iOS Client ID | — | ✅ (`EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`) | — | — | — |
| Google Web Client ID (mobile-side) | — | ✅ (`EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`) | — | — | — |
| Google iOS reverse-DNS scheme | — | (in `app.config.ts` `iosUrlScheme`) | — | — | — |
| Sentry DSN | — | ✅ | — | — | — |
| PostHog API key | — | ✅ | — | — | — |
| RevenueCat iOS key (Phase 4) | — | ✅ | — | — | — |
| RevenueCat Android key (Phase 4) | — | ✅ | — | — | — |
| `EXPO_TOKEN` | — | — | — | — | ✅ |

`/.env.local` and `apps/mobile/.env` and `supabase/.env.local` are all in `.gitignore` — verified.
