# Apple Sign-In Setup

**What you'll get:** Apple authentication working end-to-end on iPhone. Requires an Apple Developer Program membership ($99/yr), an App ID, a Services ID, a signing key (.p8), and a JWT secret generated from those for Supabase.

**Time:** ~30-60 min once the Apple Developer Program membership is approved. **Apple's review of the membership signup can take 24-48h** — start this first.

**Where the values land:** Supabase dashboard → Authentication → Providers → Apple. (Optional duplicate in `supabase/.env.local` for local OAuth testing.)

---

## 1. Apple Developer Program membership

1. Go to https://developer.apple.com/programs/ and click **Enroll**.
2. Sign in with your Apple ID (or create one with a real name + valid payment method).
3. Choose **Individual** (or **Organization** if you have a D-U-N-S number).
4. Pay $99 (annual). Apple reviews the application — typically 24-48h, sometimes longer.
5. Once approved, you'll get an email and your Apple ID gains access to https://developer.apple.com/account/resources

**Stop here until Apple approves.** The next steps require a paid membership.

---

## 2. Create the App ID (your iOS app's identifier)

1. https://developer.apple.com/account/resources/identifiers/list
2. Click **+** → **App IDs** → **App** → **Continue**.
3. Description: `LeanBuddy Mobile`
4. Bundle ID: **Explicit** → `app.leanbuddy.mobile` (must match `app.config.ts`)
5. Capabilities: scroll to **Sign In with Apple** → check the box.
6. Click **Continue** → **Register**.

## 3. Create the Services ID (separate from App ID — used for OAuth callback)

1. Same page → **+** → **Services IDs** → **Continue**.
2. Description: `LeanBuddy Sign In`
3. Identifier: `app.leanbuddy.signin` (different from the App ID; suggested suffix `.signin`)
4. Click **Continue** → **Register**.
5. Click into the new Services ID → check **Sign In with Apple** → **Configure**.
6. **Primary App ID:** select `app.leanbuddy.mobile` (the one created in step 2).
7. **Domains and Subdomains:** `<YOUR_SUPABASE_PROJECT_REF>.supabase.co`
   - Find your project ref at https://supabase.com/dashboard → your project → URL says `https://<ref>.supabase.co`
8. **Return URLs:** `https://<YOUR_SUPABASE_PROJECT_REF>.supabase.co/auth/v1/callback`
9. **Save** → **Continue** → **Save**.

## 4. Create the signing Key (.p8)

This is what Apple uses to sign your auth assertions. **You can only download the .p8 file ONCE.** Treat it as a secret.

1. https://developer.apple.com/account/resources/authkeys/list
2. Click **+** → name: `LeanBuddy Sign In Key`.
3. Check **Sign In with Apple** → **Configure** → select your App ID `app.leanbuddy.mobile` → **Save**.
4. Click **Continue** → **Register**.
5. **Download** the .p8 file (e.g., `AuthKey_ABC123XYZ.p8`). Store it somewhere safe (not in the repo).
6. Note the **Key ID** (10-char alphanumeric, shown on the page).

## 5. Get your Team ID

1. https://developer.apple.com/account
2. Top-right or under **Membership Details** → **Team ID** (10-char alphanumeric).

You now have everything Apple needs you to capture:
- **Services ID:** `app.leanbuddy.signin`
- **Team ID:** (10 chars)
- **Key ID:** (10 chars)
- **.p8 file** contents

---

## 6. Generate the JWT secret for Supabase

Supabase wants a JWT (signed with your .p8) as the OAuth secret. There are several tools — pick one:

### Option A: Web tool (easiest)

1. Go to https://github.com/dx-tooling/sign-in-with-apple-jwt-generator (run locally, never paste secrets to a hosted version).
2. Or use a CLI tool like https://github.com/iridakos/sign_in_with_apple_jwt_generator
3. Inputs: Team ID + Key ID + Services ID + .p8 file path.
4. Output: a long JWT string (ES256 signed). **Valid for max 6 months** — set expiration to 6 months.
5. Note the expiration date in your calendar — you'll need to regenerate before then.

### Option B: One-off Node.js script

```javascript
// gen-apple-jwt.js (DO NOT COMMIT — has secrets)
const jwt = require('jsonwebtoken')
const fs = require('fs')

const teamId = 'YOUR_TEAM_ID'
const keyId = 'YOUR_KEY_ID'
const clientId = 'app.leanbuddy.signin'
const privateKey = fs.readFileSync('AuthKey_YOUR_KEY_ID.p8')

const token = jwt.sign(
  {
    iss: teamId,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 180,  // 180 days
    aud: 'https://appleid.apple.com',
    sub: clientId,
  },
  privateKey,
  { algorithm: 'ES256', header: { alg: 'ES256', kid: keyId } },
)

console.log(token)
```

Run: `npm i jsonwebtoken && node gen-apple-jwt.js` — copy the output JWT.

---

## 7. Configure Supabase

1. https://supabase.com/dashboard/project/&lt;ref&gt;/auth/providers
2. Find **Apple** → toggle **Enable**.
3. **Client IDs:** `app.leanbuddy.mobile,app.leanbuddy.signin` (comma-separated, **both** entries are required)
4. **Secret Key (for OAuth):** paste the JWT from step 6.
5. Save.

## 8. Verify on a real iPhone (Task 23 territory)

Apple Sign-In **cannot be tested on iOS Simulator** — must be a real iPhone signed into iCloud.

```bash
cd /c/Coding_Projects/leanbuddy/apps/mobile
pnpm exec eas build --profile development --platform ios
```

Wait for the build (~15-30 min on EAS free tier), install on iPhone, launch the app:
1. Sign in via Apple → choose to share or hide email.
2. Should land on the "Welcome, &lt;name&gt;" home screen.
3. Verify in Supabase dashboard → Authentication → Users — your Apple ID UUID should appear with the right `auth_provider`.
4. Verify in Supabase Studio → Table editor → `public.users` — row created with `email_is_relay = true` if you chose "Hide my email" or `false` if you shared the real one.

---

## Common gotchas

- **`invalid_client` on first sign-in attempt** is almost always one of:
  1. Services ID is missing from the Supabase **Client IDs** list (it must include BOTH `app.leanbuddy.mobile` AND `app.leanbuddy.signin`).
  2. Return URL on the Services ID doesn't match `https://<ref>.supabase.co/auth/v1/callback` exactly (no trailing slash, correct project ref).
  3. JWT secret expired (6 month max).
- **Hide My Email returns null email on subsequent sign-ins** — Apple only returns the email + full name on the *first* authorization. Our `apple.ts` handles this (`user.email ?? null`). Don't expect to capture the email on every sign-in.
- **Cannot test on Simulator** — full stop, must use real device. Add a real iPhone to your test plan.
- **The .p8 file disappears after one download** — re-downloading is impossible. If you lose it, revoke the key in Apple Dev Portal and create a new one (with new Key ID).
- **JWT expires in 6 months max** — Apple enforces this. Set a calendar reminder to regenerate.

## References

- Supabase docs: https://supabase.com/docs/guides/auth/social-login/auth-apple
- Apple's Sign In with Apple guide: https://developer.apple.com/sign-in-with-apple/
- expo-apple-authentication docs: https://docs.expo.dev/versions/latest/sdk/apple-authentication/
