# LeanBuddy

Cross-platform Gen Z weight-loss app with multi-mascot AI personalities.

See `docs/superpowers/specs/2026-04-20-leanbuddy-design.md` for the full design spec.

## Quickstart

```bash
pnpm install
pnpm supabase:start
cd apps/mobile && pnpm dev
```

## Architecture

- `apps/mobile` — Expo + React Native client
- `packages/shared` — Types/utils shared between client and Supabase functions
- `supabase/` — Database migrations and Edge Functions

## Documentation

- `docs/superpowers/specs/` — Design specs
- `docs/superpowers/plans/` — Implementation plans

## Environment Setup

Copy `apps/mobile/.env.example` to `apps/mobile/.env` and fill in real values
from Supabase, Google Cloud, Sentry, and PostHog dashboards.

Copy `supabase/.env.example` to `supabase/.env.local` and fill in backend
auth provider credentials (only needed for local OAuth testing; remote project
uses the Supabase dashboard).

### Required GitHub repo secrets (Settings → Secrets and variables → Actions)

- `EXPO_TOKEN` — generate at https://expo.dev/accounts/.../settings/access-tokens (used by EAS Build workflow)
- `SUPABASE_ACCESS_TOKEN` — from https://supabase.com/dashboard/account/tokens (used by Supabase Deploy workflow)
- `SUPABASE_PROJECT_REF` — from your Supabase project URL
- `SUPABASE_DB_PASSWORD` — the DB password set when you created the Supabase project

### Accounts needed before Phase 0 soft-launch

| Service | Purpose | Setup |
|---|---|---|
| Apple Developer Program ($99/yr) | iOS App Store + Sign In with Apple | https://developer.apple.com |
| Google Play Console ($25 once) | Android Play Store + Google Sign-In Android client | https://play.google.com/console |
| Supabase cloud project | Remote auth + Postgres + Edge Functions | https://supabase.com |
| Sentry | Error reporting | https://sentry.io |
| PostHog | Product analytics | https://us.posthog.com |
| RevenueCat | Subscription management (Phase 4) | https://app.revenuecat.com |
| EAS / Expo | Cloud builds | https://expo.dev |
| GitHub | Source + CI | https://github.com |
