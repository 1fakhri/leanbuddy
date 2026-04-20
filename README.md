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
