# Sentry Setup

**What you'll get:** a DSN string for the React Native project. With it set, `Sentry.captureException` reports go to your Sentry dashboard. With it unset, our wrapper no-ops gracefully — the app still runs.

**Time:** ~5 min. **Cost:** free up to 5k errors/month.

---

## 1. Create the Sentry account

1. Go to https://sentry.io and click **Get started**.
2. Sign up (Google sign-in is fastest).
3. When asked for organization name, use something like `leanbuddy` or your handle.

## 2. Create the React Native project

1. From the dashboard, click **+ Create Project**.
2. Platform: select **React Native**.
3. Project name: `leanbuddy-mobile`.
4. Team: default (or create one).
5. Click **Create Project**.

Sentry shows a setup wizard — **skip it**. (We installed `@sentry/react-native` manually in Task 16 and intentionally avoided `@sentry/wizard` because it rewrites `app.config.ts`.)

## 3. Copy the DSN

1. From the project view, click **⚙️ Settings** (top right) → **Client Keys (DSN)**.
2. Copy the DSN string. Format: `https://<key>@o<org-id>.ingest.sentry.io/<project-id>`

## 4. Put it in the .env

Add to `apps/mobile/.env`:

```
EXPO_PUBLIC_SENTRY_DSN=https://<your-dsn-here>
```

## 5. Verify

After putting the DSN in `.env`, restart Metro and launch the app on a sim/device:
```bash
cd /c/Coding_Projects/leanbuddy/apps/mobile
pnpm dev
```

Sign in, then tap the orange **"Trigger test error (dev only)"** button on the home screen. Within ~30 sec, the error should appear in Sentry's **Issues** tab as `LeanBuddy Phase 0 Sentry test`.

---

## Optional: Phase 1+ native crash symbolication

In Phase 0, JS-layer errors (the dev test button) are captured fine. **Native crashes** (e.g., RN bridge errors) need extra config:

1. Add `'@sentry/react-native/expo'` to the `plugins` array in `apps/mobile/app.config.ts`.
2. Generate a Sentry **Auth Token** at Settings → Account → Auth Tokens → Create New Token (scope: `project:releases`).
3. Add as GitHub secret `SENTRY_AUTH_TOKEN` for EAS Build to upload source maps.

We deferred this to Phase 1+. Not needed for Task 23 smoke test (the dev test button hits JS only).

---

## Common gotchas

- **Don't run `npx @sentry/wizard`** — it rewrites `app.config.ts` and may drop our other plugin entries (`expo-router`, `expo-apple-authentication`). Manual install we already did is the correct path.
- **Free tier quota:** 5k errors/month. Sentry will throttle additional events past that. For Phase 0 dev/QA volume this is plenty.
- **The DSN is not secret** — it's bundled into the client app and visible to anyone who decompiles it. Sentry rate-limits abuse server-side. Treat it as a public identifier, not a secret.

## References

- https://docs.sentry.io/platforms/react-native/manual-setup/
- https://docs.sentry.io/product/sentry-basics/dsn-explainer/
