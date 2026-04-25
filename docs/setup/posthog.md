# PostHog Setup

**What you'll get:** a Project API key (starts with `phc_`). With it set, the app captures `sign_in_succeeded`, `sign_out`, and lifecycle events. With it unset, the wrapper no-ops gracefully.

**Time:** ~5 min. **Cost:** free up to 1M events/month.

---

## 1. Create the PostHog account

1. Go to https://us.posthog.com and click **Sign up**.
2. Use the EU host instead (https://eu.posthog.com) only if you have GDPR-strict requirements — defaults to US. Our `.env.example` defaults to `https://us.i.posthog.com`.
3. Verify the email + create the org (`leanbuddy` is fine).

## 2. Create the project

1. From dashboard → **+ New project**.
2. Name: `leanbuddy-mobile`.
3. Click create.

## 3. Copy the Project API Key

1. From project view → bottom-left avatar → **Project settings** → **General**.
2. Find **Project API Key** (starts with `phc_`).
3. Copy it.

## 4. Put it in the .env

Add to `apps/mobile/.env`:

```
EXPO_PUBLIC_POSTHOG_KEY=phc_<your-key-here>
EXPO_PUBLIC_POSTHOG_HOST=https://us.i.posthog.com
```

(Use `https://eu.i.posthog.com` if you signed up on EU host.)

## 5. Verify

After setting the key, restart Metro + launch on sim/device:
```bash
cd /c/Coding_Projects/leanbuddy/apps/mobile
pnpm dev
```

Sign in via Apple or Google. Within ~30 sec, the event should appear in PostHog → **Activity** (or **Events** in older UI):
- `sign_in_succeeded` with property `provider: apple` or `provider: google`
- App lifecycle events (`Application Opened`, etc.) auto-captured

Then sign out → `sign_out` event appears.

---

## Common gotchas

- **Project API Key vs Personal API Key:** make sure you copy the **Project** API Key (`phc_...`), NOT the Personal API Key (`phx_...`). The personal key has account-wide write access; the project key is what the SDK should use.
- **The key is not secret** — same as Sentry DSN, it's bundled into the client app. PostHog enforces rate limits server-side.
- **EU vs US host:** if you signed up on EU, the SDK must point at `https://eu.i.posthog.com` — events sent to the wrong host return 200 OK but get dropped silently. The dashboard URL host (eu.posthog.com vs us.posthog.com) tells you which.
- **`captureAppLifecycleEvents: true`** is enabled in our wrapper — you'll see Application Opened/Closed events automatically. No extra wiring needed.

## References

- https://posthog.com/docs/libraries/react-native
- https://posthog.com/docs/api/post-only-endpoints
