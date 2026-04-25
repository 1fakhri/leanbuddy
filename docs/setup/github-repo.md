# GitHub Repository Setup

**What you'll get:** the repo on GitHub + 4 secrets so the CI workflows in `.github/workflows/` can run on PRs and pushes.

**Time:** ~10 min. **Cost:** free for private repos on personal accounts.

**Prerequisites:** all other accounts existing (you'll add their secrets here). At minimum, do this AFTER [eas-expo.md](eas-expo.md) (need `EXPO_TOKEN`) and have your Supabase access token / project ref / DB password handy.

---

## 1. Create the repo

1. https://github.com/new
2. **Owner:** your account (or a GitHub org you control).
3. **Repository name:** `leanbuddy`
4. **Visibility:** **Private** (commit history will include design docs that may have business context).
5. **Initialize:** do NOT add README, .gitignore, or LICENSE — we already have those locally.
6. **Create repository**.

## 2. Push the local repo

GitHub shows a "...or push an existing repository" snippet — use the SSH form:

```bash
cd /c/Coding_Projects/leanbuddy
git remote add origin git@github.com:<your-username>/leanbuddy.git
git branch -M master   # already on master, just confirms
git push -u origin master
```

If you're using HTTPS instead of SSH:
```bash
git remote add origin https://github.com/<your-username>/leanbuddy.git
git push -u origin master
```

You may need a [Personal Access Token](https://github.com/settings/tokens) for HTTPS auth (or just `gh auth login`).

After push, the GitHub Actions tab will show the **CI** workflow firing on the master push. It should:
- Install pnpm + deps
- Run `pnpm lint` (clean)
- Run `pnpm typecheck` (clean)
- Run `pnpm test` (6/6 pass)

If it fails, debug from the Actions logs before continuing.

## 3. Add the repo secrets

Settings → **Secrets and variables** → **Actions** → **New repository secret**.

Add all 4:

| Secret name | Value | Source |
|---|---|---|
| `EXPO_TOKEN` | Your Expo access token | https://expo.dev/accounts/&lt;you&gt;/settings/access-tokens (see [eas-expo.md](eas-expo.md) step 4) |
| `SUPABASE_ACCESS_TOKEN` | Your Supabase API access token | https://supabase.com/dashboard/account/tokens |
| `SUPABASE_PROJECT_REF` | Your Supabase project ref | The alphanumeric portion of your Supabase project URL (e.g., for `https://abcdefgh.supabase.co`, ref is `abcdefgh`) |
| `SUPABASE_DB_PASSWORD` | Your Supabase database password | Set when you created the Supabase project. If forgotten: Supabase dashboard → Settings → Database → Reset password (warning: also resets local sync) |

The values are the same ones currently in your local `/.env.local`.

## 4. Verify the workflows

After adding secrets, manually trigger them or push a test change:

**Test the EAS preview workflow:** open a small PR (e.g., a comment-only edit in `apps/mobile/`). Within ~5 min the **EAS Preview Build** workflow should fire and start a build. You can watch progress at https://expo.dev/accounts/&lt;you&gt;/projects/leanbuddy/builds.

**Test the Supabase deploy workflow:** push a no-op migration commit to master (or wait until the next migration push). The workflow runs `supabase db push --linked` against the remote.

## 5. (Optional) Branch protection rules

Recommended once you have collaborators or want to enforce CI before merge:

Settings → **Branches** → **Add branch ruleset**:
- Branch name pattern: `master`
- Require a pull request before merging
- Require status checks to pass: select `ci` (the workflow from `.github/workflows/ci.yml`)
- Require branches to be up to date

---

## Common gotchas

- **Secret names are case-sensitive** and must match the workflow file references exactly. The 4 names above match what `.github/workflows/*.yml` look up via `${{ secrets.NAME }}`.
- **`SUPABASE_DB_PASSWORD` is not stored in plaintext on Supabase** — they only have a hash. If you forgot it, you must reset, which invalidates current connection strings.
- **`EXPO_TOKEN` scope matters** — the default access token has full account permissions. For higher security, use a project-scoped token (Expo settings has finer-grained options).
- **First workflow run after adding secrets requires a new push** — secrets aren't retroactively applied to running jobs. If a job failed before secrets were added, push a no-op commit to re-trigger.
- **The repo currently has commits on `master` not `main`** — both are listed as triggers in `ci.yml`/`supabase-deploy.yml` push branches. If you rename `master` → `main` later, GitHub redirects refs but verify the Actions still trigger.

## References

- GitHub Actions secrets: https://docs.github.com/en/actions/security-guides/using-secrets-in-github-actions
- Branch protection rules: https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/managing-a-branch-protection-rule
