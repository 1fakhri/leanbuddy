# EAS / Expo Setup

**What you'll get:** an EAS account + project + access token. Required to build the dev clients (`.ipa` for iPhone, `.apk` for Android) you need for Task 23 smoke testing. Also unlocks `EXPO_TOKEN` for the GitHub Actions EAS build workflow.

**Time:** ~15 min. **Cost:** free at our usage. **Do this first** — Google Sign-In's Android client needs an SHA-1 fingerprint that EAS generates.

---

## 1. Create the Expo account

1. Go to https://expo.dev and click **Sign Up**.
2. Pick a username (becomes your account slug — used in EAS URLs).
3. Verify the email.

## 2. Log in locally

```bash
cd /c/Coding_Projects/leanbuddy
pnpm exec eas login
```

Enter the username + password. CLI confirms with `Logged in as <username>`.

Verify:
```bash
pnpm exec eas whoami
```

## 3. Initialize the EAS project

This creates the EAS project record + auto-fills `extra.eas.projectId` in `app.config.ts` (replacing the current `PLACEHOLDER_AT_EAS_INIT`).

```bash
cd /c/Coding_Projects/leanbuddy/apps/mobile
pnpm exec eas init
```

When prompted:
- Slug: `leanbuddy` (matches `app.config.ts`)
- Owner: your username

After this, open `apps/mobile/app.config.ts` and verify `extra.eas.projectId` now has a real UUID instead of `PLACEHOLDER_AT_EAS_INIT`. **Commit this change**:

```bash
cd /c/Coding_Projects/leanbuddy
git add apps/mobile/app.config.ts
git commit -m "chore(mobile): set EAS project ID after eas init"
```

## 4. Generate an access token (for CI)

1. Open https://expo.dev/accounts/&lt;your-username&gt;/settings/access-tokens
2. Click **Create token**
3. Name: `leanbuddy-github-ci`
4. Copy the token (shown once — paste into the GitHub secret in step 5 below)

## 5. Add as GitHub repo secret

Once the GitHub repo exists (see [github-repo.md](github-repo.md)):
- Settings → Secrets and variables → Actions → **New repository secret**
- Name: `EXPO_TOKEN`
- Value: paste the token from step 4

## 6. (Optional) Get the Android SHA-1 fingerprint

Needed for Google's Android OAuth client ([google-sign-in.md](google-sign-in.md)).

```bash
cd /c/Coding_Projects/leanbuddy/apps/mobile
pnpm exec eas credentials --platform android
```

Pick `production` or `preview` profile when prompted. EAS will either show an existing keystore's SHA-1, or generate a new one. Copy the SHA-1 line (format: `XX:XX:XX:...:XX`).

---

## Verify

```bash
cd /c/Coding_Projects/leanbuddy/apps/mobile
pnpm exec eas project:info
```

Should print the project name + ID + owner.

---

## Common gotchas

- **`eas init` overwrites `app.config.ts`** if you let it. The current `app.config.ts` is hand-tuned. EAS only needs to set the `extra.eas.projectId` field — verify nothing else changed before committing.
- **Free tier build limits:** ~30 builds/month + queue waits 15-60 min during peak. Plan smoke-test builds in advance.
- **iOS builds need Apple Dev Program membership** ([apple-sign-in.md](apple-sign-in.md)) for code-signing — EAS can manage the cert/profile automatically once the Apple account is linked.
- **The Expo CLI may prompt to create credentials** on first build. Let EAS manage them (default).

## References

- https://docs.expo.dev/build/setup/
- https://docs.expo.dev/build/configuration/
