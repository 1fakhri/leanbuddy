# Google Sign-In Setup

**What you'll get:** Three OAuth client IDs (Web, iOS, Android) + Web Client Secret. With them set, Google Sign-In works on iOS + Android.

**Time:** ~30 min. **Cost:** free.

**Prerequisites:** [eas-expo.md](eas-expo.md) for the Android SHA-1 fingerprint.

---

## 1. Create / pick a Google Cloud Project

1. Go to https://console.cloud.google.com
2. Top bar → project selector → **New project**.
3. Name: `leanbuddy`. Skip the organization unless you have a Google Workspace.
4. Click **Create**.

## 2. Configure the OAuth consent screen (one-time)

Required before creating any OAuth client.

1. Left nav → **APIs & Services** → **OAuth consent screen**.
2. **User type:** External (unless you have a Workspace).
3. Click **Create**.
4. Fill in:
   - App name: `LeanBuddy`
   - User support email: your email
   - Developer contact: your email
   - App logo, app domain — skip for now
5. **Scopes:** click **Add or remove scopes** → check `email`, `profile`, `openid` → **Update**.
6. **Test users:** add yourself + any other tester emails. (Required while app is in testing mode; you can verify + publish later.)
7. **Save and continue** through remaining screens.

## 3. Create the **Web** OAuth Client (used by Supabase callback)

1. Left nav → **APIs & Services** → **Credentials**.
2. **+ Create Credentials** → **OAuth client ID**.
3. **Application type:** Web application.
4. Name: `leanbuddy-web`.
5. **Authorized JavaScript origins:** leave empty (Supabase doesn't need it).
6. **Authorized redirect URIs:** add `https://<YOUR_SUPABASE_PROJECT_REF>.supabase.co/auth/v1/callback`
7. **Create**.
8. Copy:
   - **Client ID** → goes into `apps/mobile/.env` as `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`
   - **Client Secret** → goes into Supabase dashboard (step 6 below)

## 4. Create the **iOS** OAuth Client (used by mobile native flow)

1. Same Credentials page → **+ Create Credentials** → **OAuth client ID**.
2. **Application type:** iOS.
3. Name: `leanbuddy-ios`.
4. **Bundle ID:** `app.leanbuddy.mobile` (must match `app.config.ts`)
5. **Create**.
6. Copy:
   - **Client ID** (e.g., `123456789-abcd.apps.googleusercontent.com`) → `apps/mobile/.env` as `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`
   - **iOS URL scheme** (Google shows it after creation; format `com.googleusercontent.apps.123456789-abcd`) → goes into `apps/mobile/app.config.ts` (replace `PLACEHOLDER`)

## 5. Create the **Android** OAuth Client

Needs the SHA-1 fingerprint from EAS.

1. First, get the SHA-1:
   ```bash
   cd /c/Coding_Projects/leanbuddy/apps/mobile
   pnpm exec eas credentials --platform android
   ```
   Pick `production` or `preview`. EAS will either show the existing keystore's SHA-1 or generate a new one. Copy the **SHA-1** line (format `XX:XX:XX:...:XX`).

2. Same Credentials page → **+ Create Credentials** → **OAuth client ID**.
3. **Application type:** Android.
4. Name: `leanbuddy-android`.
5. **Package name:** `app.leanbuddy.mobile`
6. **SHA-1 certificate fingerprint:** paste the value from step 1.
7. **Create**.

(No env var to copy — Android OAuth resolves automatically from the package + SHA-1 match. The Web Client ID still drives the actual sign-in via the SDK on Android.)

---

## 6. Configure Supabase

1. https://supabase.com/dashboard/project/&lt;ref&gt;/auth/providers
2. Find **Google** → toggle **Enable**.
3. **Client ID:** the **Web** Client ID from step 3 (yes, Web — this is the canonical OAuth identity for Supabase).
4. **Client Secret:** the Web Client Secret from step 3.
5. **Skip nonce check:** toggle **ON** (already in our local `config.toml`; this is the cloud-side equivalent — required for native iOS/Android Google Sign-In to work because the native SDKs don't send a Supabase-compatible nonce).
6. Save.

## 7. Update mobile config

Edit `apps/mobile/.env`:
```
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=<Web Client ID from step 3>
EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID=<iOS Client ID from step 4>
```

Edit `apps/mobile/app.config.ts` — find the line:
```typescript
// ['@react-native-google-signin/google-signin', { iosUrlScheme: 'com.googleusercontent.apps.PLACEHOLDER' }], // Task 14 — ...
```

Uncomment and replace `PLACEHOLDER` with the reverse-DNS scheme from step 4. The result should look like:
```typescript
[
  '@react-native-google-signin/google-signin',
  { iosUrlScheme: 'com.googleusercontent.apps.123456789-abcd' },
],
```

(Strip the leading `// ` and remove the trailing `// Task 14 — ...` comment.)

Commit:
```bash
cd /c/Coding_Projects/leanbuddy
git add apps/mobile/app.config.ts
git commit -m "chore(mobile): activate Google Sign-In plugin with real iOS URL scheme"
```

## 8. Verify on iOS + Android (Task 23)

Both platforms work in real OAuth flow only with a dev build (Expo Go doesn't support custom native modules):
```bash
cd /c/Coding_Projects/leanbuddy/apps/mobile
pnpm exec eas build --profile development --platform all
```

Install both builds, sign in via Google. Should land on home screen with email-derived name. Verify a row appears in Supabase `public.users` with `auth_provider = 'google'` and `email_is_relay = false`.

---

## Common gotchas

- **OAuth consent screen "Unverified app" warning:** while in testing mode, only listed test users can sign in. Add anyone testing the app to the test users list. To remove the warning publicly, submit for verification (slow, only needed for store launch).
- **Android sign-in fails after fresh build with no clear error:** SHA-1 fingerprint mismatch. EAS regenerates keystores per profile (development vs preview vs production) — each needs its own SHA-1 entry in the Google Cloud Android client. You can register multiple SHA-1s.
- **iOS sign-in returns immediately as cancel:** the `iosUrlScheme` in `app.config.ts` is wrong. The reverse-DNS form must match the iOS Client ID exactly (e.g., `123456789-abcd.apps.googleusercontent.com` becomes `com.googleusercontent.apps.123456789-abcd`).
- **`skip_nonce_check: false` in Supabase causes nonce mismatch errors** on native sign-in. Toggle it ON for both local config and the dashboard.
- **Don't put the iOS or Android Client Secret in the SDK** — they don't have one. Only the Web Client has a secret, and that secret stays server-side (Supabase dashboard).

## References

- Supabase docs: https://supabase.com/docs/guides/auth/social-login/auth-google
- React Native Google Sign-In: https://react-native-google-signin.github.io/docs/setting-up/expo
- Google OAuth setup: https://developers.google.com/identity/protocols/oauth2
