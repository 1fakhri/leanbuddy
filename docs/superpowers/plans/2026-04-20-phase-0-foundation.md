# LeanBuddy Phase 0 — Foundation Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Stand up the technical foundation: pnpm monorepo, mobile app skeleton (Expo + RN + NativeWind + Expo Router), Supabase backend with the full v1 schema + RLS policies + pure-SQL pg_cron jobs, auth (Apple + Google sign-in), monitoring (Sentry + PostHog), RevenueCat scaffolded (no products yet), and CI/CD (GitHub Actions + EAS Build). End-state demo: install app → sign in (Apple or Google) → see "Welcome {name}" → sign out.

**Architecture:** pnpm monorepo with `apps/mobile` (Expo + RN), `packages/shared` (types/utils that need to live in both client and server), `supabase/` (schema migrations + edge function scaffolding). All client→DB access goes through Supabase Auth (RLS-secured); Edge Functions (Phase 3+) will use service role for LLM proxy and Pro-tier gating. Mobile app deployed via EAS for preview builds on PRs.

**Tech Stack:** React Native (Expo SDK 52+), TypeScript (strict), **NativeWind v4** (Tailwind for React Native — chosen over Tamagui after Task 3 review surfaced 2.0-rc type-suppression debt), Expo Router (file-based routing), Supabase (Postgres + Auth + Storage + Edge Functions, all CLI-managed), `expo-apple-authentication`, `@react-native-google-signin/google-signin`, `react-native-purchases` (RevenueCat), `@sentry/react-native`, `posthog-react-native`, GitHub Actions, EAS Build, pnpm workspaces, Vitest, `@testing-library/react`, Biome (lint + format).

> **STYLING NOTE FOR ALL FUTURE TASKS:** This plan was originally written for Tamagui. After Task 3 review, the project switched to NativeWind v4. When you encounter `import { YStack, H1, H2, Paragraph, Button, Spinner, TamaguiProvider } from 'tamagui'` anywhere below, **translate to NativeWind**:
> - `<YStack flex={1} alignItems="center" justifyContent="center" padding="$N">` → `<View className="flex-1 items-center justify-center p-N">`
> - `<H1>` → `<Text className="text-3xl font-bold">`
> - `<H2>` → `<Text className="text-2xl font-bold">`
> - `<Paragraph theme="alt2">` → `<Text className="text-slate-500 dark:text-slate-400">`
> - `<Button size="$5" theme="active">` → `<Pressable className="rounded-xl bg-slate-900 px-6 py-3"><Text className="text-white">...</Text></Pressable>`
> - `<Spinner>` → `<ActivityIndicator>` from `react-native`
> - `<TamaguiProvider>` → not needed (NativeWind has no provider; just `import '../global.css'` in root layout, already done in Task 3)
>
> Tap dimensions/spacing scale: Tamagui `$1=4`, `$2=8`, `$3=12`, `$4=16`, `$5=20`, `$6=24`. NativeWind: `1=4px, 2=8px, 3=12px, 4=16px, 5=20px, 6=24px` — same scale.

**Spec reference:** `docs/superpowers/specs/2026-04-20-leanbuddy-design.md`

**Phase scope:** This plan covers Phase 0 only (~2 weeks of focused work). Phases 1-6 will be planned separately as we approach them, with each phase plan informed by what we learn shipping the prior phase.

---

## Prerequisites (one-time human setup before starting)

Before this plan starts, the following accounts/tools must be ready. None of this is automatable — it's the human's job:

1. **Apple Developer Program** ($99/yr) — needed for Apple Sign-In + App Store Connect access. Sign up at https://developer.apple.com.
2. **Google Play Console** ($25 one-time) — needed for Google Sign-In + Play Store. Sign up at https://play.google.com/console.
3. **Supabase account** — free tier OK for Phase 0. Create org + project at https://supabase.com.
4. **Expo / EAS account** — free for CI builds in Phase 0. Sign up at https://expo.dev.
5. **GitHub repository** — create `leanbuddy` repo (private). Push the existing local repo to it.
6. **RevenueCat account** — free tier OK. Create project at https://app.revenuecat.com (no products yet, just the SDK key).
7. **Sentry account** — free tier OK. Create RN project at https://sentry.io.
8. **PostHog account** — free tier OK. Create project at https://us.posthog.com.
9. **Local dev tools installed:**
   - Node 20+ LTS
   - pnpm 9+ (`npm install -g pnpm`)
   - Supabase CLI:
     - **macOS:** `brew install supabase/tap/supabase`
     - **Windows:** Either `scoop install supabase` (after installing Scoop), OR download from https://github.com/supabase/cli/releases (recommended — fewer prereqs)
     - **All platforms (fallback):** `pnpm dlx supabase` works without global install
   - Docker Desktop (for local Supabase)
   - Xcode 15+ (Mac only — for iOS builds)
   - Android Studio + Android SDK (for Android builds)
   - Expo CLI auto-installed via npx
10. **Reference devices for manual testing:** iPhone 12+ on iOS 16+, Pixel 6a+ on Android 13+.

---

## File Structure (Phase 0 deliverable)

```
leanbuddy/
├── .github/
│   └── workflows/
│       ├── ci.yml                              # Lint + typecheck + test on PR
│       └── eas-preview.yml                     # EAS preview builds on PR
├── apps/
│   └── mobile/
│       ├── app/                                # Expo Router screens
│       │   ├── _layout.tsx                     # Root layout with TamaguiProvider + auth guard
│       │   ├── (auth)/                         # Unauthenticated screens
│       │   │   ├── _layout.tsx
│       │   │   ├── welcome.tsx                 # Landing screen
│       │   │   └── sign-in.tsx                 # Apple + Google sign-in buttons
│       │   └── (app)/                          # Authenticated screens
│       │       ├── _layout.tsx                 # Protected layout
│       │       └── index.tsx                   # "Welcome {name}" stub home
│       ├── src/
│       │   ├── lib/
│       │   │   ├── env.ts                      # Typed env access
│       │   │   ├── supabase.ts                 # Supabase client init
│       │   │   └── auth/
│       │   │       ├── apple.ts                # Apple sign-in flow
│       │   │       ├── google.ts               # Google sign-in flow
│       │   │       └── index.ts                # Public auth API
│       │   ├── hooks/
│       │   │   └── useSession.ts               # Session reactivity hook
│       │   ├── components/
│       │   │   └── ui/                         # Reusable UI primitives (empty in P0, scaffolded)
│       │   │       └── .gitkeep
│       │   └── monitoring/
│       │       ├── sentry.ts                   # Sentry init
│       │       └── posthog.ts                  # PostHog init
│       ├── tests/                              # Vitest tests (unit + component)
│       │   ├── lib/
│       │   │   ├── env.test.ts
│       │   │   └── auth/
│       │   │       └── mocks.ts                # Shared auth mocks
│       │   └── hooks/
│       │       └── useSession.test.tsx
│       ├── tamagui.config.ts                   # Tamagui theme + tokens
│       ├── app.config.ts                       # Typed Expo config (env-aware)
│       ├── babel.config.js
│       ├── metro.config.js
│       ├── tsconfig.json
│       ├── package.json
│       ├── .env.example
│       ├── eas.json                            # EAS Build profiles
│       └── google-services.example.json        # Template for Google Sign-In on Android
├── packages/
│   └── shared/
│       ├── src/
│       │   ├── types/
│       │   │   └── database.ts                 # Generated from Supabase via `supabase gen types`
│       │   └── index.ts                        # Re-exports
│       ├── package.json
│       └── tsconfig.json
├── supabase/
│   ├── migrations/
│   │   ├── 20260420000000_initial_schema.sql   # All 20 tables from spec §6
│   │   ├── 20260420000001_rls_policies.sql     # RLS on every table
│   │   └── 20260420000002_pg_cron_jobs.sql     # 3 pure-SQL cron jobs from spec §4
│   ├── functions/
│   │   └── _shared/
│   │       └── README.md                       # Notes for Phase 3+ Edge Functions
│   ├── seed.sql                                # Optional dev seed data
│   └── config.toml                             # Supabase project config
├── .gitignore                                   # Already exists from brainstorming
├── .nvmrc                                       # Node version pin
├── biome.json                                   # Biome config (lint + format)
├── package.json                                 # Workspace root
├── pnpm-workspace.yaml
├── pnpm-lock.yaml                               # Generated, committed
├── tsconfig.base.json                           # Shared TS config
└── README.md                                    # Quickstart
```

---

## Chunk 1 — Monorepo + mobile skeleton

### Task 1: Initialize pnpm workspace

**Files:**
- Create: `package.json` (root)
- Create: `pnpm-workspace.yaml`
- Create: `.nvmrc`
- Create: `tsconfig.base.json`
- Create: `README.md`

- [ ] **Step 1: Create root package.json**

```json
{
  "name": "leanbuddy",
  "version": "0.0.0",
  "private": true,
  "packageManager": "pnpm@9.10.0",
  "engines": {
    "node": ">=20.0.0"
  },
  "scripts": {
    "lint": "biome check .",
    "lint:fix": "biome check --write .",
    "format": "biome format --write .",
    "typecheck": "pnpm -r typecheck",
    "test": "pnpm -r test",
    "supabase:start": "supabase start",
    "supabase:stop": "supabase stop",
    "supabase:reset": "supabase db reset",
    "supabase:gen-types": "supabase gen types typescript --local > packages/shared/src/types/database.ts"
  },
  "devDependencies": {
    "@biomejs/biome": "1.9.4",
    "typescript": "5.6.3"
  }
}
```

- [ ] **Step 2: Create pnpm-workspace.yaml**

```yaml
packages:
  - "apps/*"
  - "packages/*"
```

- [ ] **Step 3: Pin Node version**

Create `.nvmrc`:
```
20
```

- [ ] **Step 4: Create base TypeScript config**

Create `tsconfig.base.json`:
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "esModuleInterop": true,
    "allowSyntheticDefaultImports": true,
    "forceConsistentCasingInFileNames": true,
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitOverride": true,
    "noFallthroughCasesInSwitch": true,
    "skipLibCheck": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "verbatimModuleSyntax": true
  }
}
```

- [ ] **Step 5: Create README.md skeleton**

````markdown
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
````

(Outer fence uses 4 backticks so the inner fenced code block renders correctly on GitHub.)

- [ ] **Step 6: Install root dependencies**

Run: `pnpm install`
Expected: Creates `pnpm-lock.yaml`, no errors.

- [ ] **Step 7: Commit**

```bash
git add package.json pnpm-workspace.yaml .nvmrc tsconfig.base.json README.md pnpm-lock.yaml
git commit -m "chore: init pnpm monorepo workspace"
```

### Task 2: Initialize Expo mobile app

**Files:**
- Create: `apps/mobile/package.json`
- Create: `apps/mobile/tsconfig.json`
- Create: `apps/mobile/app.config.ts`
- Create: `apps/mobile/babel.config.js`
- Create: `apps/mobile/metro.config.js`
- Create: `apps/mobile/.env.example`
- Create: `apps/mobile/app/_layout.tsx`
- Create: `apps/mobile/app/index.tsx` (placeholder)
- Create: `apps/mobile/index.js` (entry point)

- [ ] **Step 1: Bootstrap Expo project**

Run from repo root:
```bash
mkdir -p apps/mobile && cd apps/mobile
npx create-expo-app@latest . --template blank-typescript --no-install
```

This creates the Expo skeleton. Then delete files we'll replace: `App.tsx`, `app.json` (we use `app.config.ts`), `tsconfig.json` (we'll write our own), `assets/*` (will repopulate later).

- [ ] **Step 2: Replace package.json**

Replace `apps/mobile/package.json`:
```json
{
  "name": "@leanbuddy/mobile",
  "version": "0.0.0",
  "main": "index.js",
  "scripts": {
    "dev": "expo start",
    "dev:ios": "expo start --ios",
    "dev:android": "expo start --android",
    "build:preview": "eas build --profile preview --platform all",
    "build:prod": "eas build --profile production --platform all",
    "typecheck": "tsc --noEmit",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "expo": "~52.0.0",
    "expo-constants": "~17.0.0",
    "expo-router": "~4.0.0",
    "expo-linking": "~7.0.0",
    "expo-status-bar": "~2.0.0",
    "expo-system-ui": "~4.0.0",
    "react": "18.3.1",
    "react-native": "0.76.3",
    "react-native-gesture-handler": "~2.20.0",
    "react-native-reanimated": "~3.16.0",
    "react-native-safe-area-context": "~4.12.0",
    "react-native-screens": "~4.1.0"
  },
  "devDependencies": {
    "@types/react": "~18.3.12",
    "vitest": "^2.1.5",
    "typescript": "5.6.3"
  }
}
```

- [ ] **Step 3: Configure TypeScript**

Create `apps/mobile/tsconfig.json`:
```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "jsx": "react-native",
    "lib": ["ESNext", "DOM"],
    "types": ["react-native", "vitest/globals"],
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["app/**/*", "src/**/*", "tests/**/*", "*.ts", "*.tsx"],
  "exclude": ["node_modules", ".expo"]
}
```

- [ ] **Step 4: Create typed Expo config**

Create `apps/mobile/app.config.ts`:
```typescript
import type { ExpoConfig, ConfigContext } from 'expo/config'

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'LeanBuddy',
  slug: 'leanbuddy',
  version: '0.0.1',
  orientation: 'portrait',
  scheme: 'leanbuddy',
  newArchEnabled: true,
  ios: {
    bundleIdentifier: 'app.leanbuddy.mobile',
    supportsTablet: false,
    usesAppleSignIn: true,
  },
  android: {
    package: 'app.leanbuddy.mobile',
    edgeToEdgeEnabled: true,
  },
  plugins: [
    'expo-router',
    'expo-apple-authentication',
    [
      '@react-native-google-signin/google-signin',
      {
        iosUrlScheme: 'com.googleusercontent.apps.PLACEHOLDER',
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    router: { origin: false },
    eas: { projectId: 'PLACEHOLDER_AT_EAS_INIT' },
  },
})
```

- [ ] **Step 5: Configure Babel + Metro**

Create `apps/mobile/babel.config.js`:
```javascript
module.exports = function (api) {
  api.cache(true)
  return {
    presets: [['babel-preset-expo', { jsxImportSource: 'react' }]],
    plugins: ['react-native-reanimated/plugin'],
  }
}
```

Create `apps/mobile/metro.config.js`:
```javascript
const { getDefaultConfig } = require('expo/metro-config')
const path = require('path')

const projectRoot = __dirname
const workspaceRoot = path.resolve(projectRoot, '../..')

const config = getDefaultConfig(projectRoot)

config.watchFolders = [workspaceRoot]
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(workspaceRoot, 'node_modules'),
]
config.resolver.disableHierarchicalLookup = true

module.exports = config
```

- [ ] **Step 6: Create env example**

Create `apps/mobile/.env.example`:
```
# Supabase
EXPO_PUBLIC_SUPABASE_URL=
EXPO_PUBLIC_SUPABASE_ANON_KEY=

# Google Sign-In
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=
EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID=

# RevenueCat (Phase 4 — leave blank for Phase 0)
EXPO_PUBLIC_REVENUECAT_IOS_KEY=
EXPO_PUBLIC_REVENUECAT_ANDROID_KEY=

# Monitoring
EXPO_PUBLIC_SENTRY_DSN=
EXPO_PUBLIC_POSTHOG_KEY=
EXPO_PUBLIC_POSTHOG_HOST=https://us.i.posthog.com
```

- [ ] **Step 7: Add Expo Router entry point**

Create `apps/mobile/index.js`:
```javascript
import 'expo-router/entry'
```

Create `apps/mobile/app/_layout.tsx` (placeholder, full version comes in Task 4):
```typescript
import { Stack } from 'expo-router'

export default function RootLayout() {
  return <Stack />
}
```

Create `apps/mobile/app/index.tsx` (placeholder):
```typescript
import { View, Text } from 'react-native'

export default function Index() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <Text>LeanBuddy — Phase 0 skeleton</Text>
    </View>
  )
}
```

- [ ] **Step 8: Install dependencies**

Run from repo root: `pnpm install`
Expected: Installs Expo + RN deps, no errors.

- [ ] **Step 9: Verify the app boots**

Run from `apps/mobile`: `pnpm dev`
Press `i` to open iOS sim (or `a` for Android emu).
Expected: App launches, shows "LeanBuddy — Phase 0 skeleton" centered on screen. No red error overlay.

- [ ] **Step 10: Commit**

```bash
git add apps/mobile/ pnpm-lock.yaml
git commit -m "feat(mobile): scaffold Expo + RN + Expo Router skeleton"
```

### Task 3: Add Tamagui (styling system)

**Files:**
- Modify: `apps/mobile/package.json`
- Create: `apps/mobile/tamagui.config.ts`
- Modify: `apps/mobile/babel.config.js`
- Modify: `apps/mobile/app/_layout.tsx`
- Modify: `apps/mobile/app/index.tsx`

- [ ] **Step 1: Install Tamagui packages**

Run from `apps/mobile`:
```bash
pnpm add tamagui @tamagui/babel-plugin @tamagui/config @tamagui/core
```

- [ ] **Step 2: Create Tamagui config with LeanBuddy theme tokens**

Create `apps/mobile/tamagui.config.ts`:
```typescript
import { createTamagui } from 'tamagui'
import { defaultConfig } from '@tamagui/config/v4'

const customConfig = createTamagui({
  ...defaultConfig,
  themes: {
    ...defaultConfig.themes,
    // Brand-specific themes added here in Phase 2 alongside mascot palettes.
  },
  tokens: {
    ...defaultConfig.tokens,
    color: {
      ...defaultConfig.tokens.color,
      // Brand neutrals — full palette comes with mascot work in Phase 2.
      brandInk: '#0F172A',
      brandPaper: '#FAFAF9',
    },
  },
})

export type AppConfig = typeof customConfig
declare module 'tamagui' {
  // eslint-disable-next-line @typescript-eslint/no-empty-interface
  interface TamaguiCustomConfig extends AppConfig {}
}

export default customConfig
```

- [ ] **Step 3: Add Tamagui Babel plugin**

Update `apps/mobile/babel.config.js`:
```javascript
module.exports = function (api) {
  api.cache(true)
  return {
    presets: [['babel-preset-expo', { jsxImportSource: 'react' }]],
    plugins: [
      [
        '@tamagui/babel-plugin',
        {
          components: ['tamagui'],
          config: './tamagui.config.ts',
          logTimings: true,
        },
      ],
      'react-native-reanimated/plugin',
    ],
  }
}
```

- [ ] **Step 4: Wrap app in TamaguiProvider**

Update `apps/mobile/app/_layout.tsx`:
```typescript
import { TamaguiProvider } from 'tamagui'
import { Stack } from 'expo-router'
import { useColorScheme } from 'react-native'
import config from '../tamagui.config'

export default function RootLayout() {
  const colorScheme = useColorScheme()
  return (
    <TamaguiProvider config={config} defaultTheme={colorScheme === 'dark' ? 'dark' : 'light'}>
      <Stack screenOptions={{ headerShown: false }} />
    </TamaguiProvider>
  )
}
```

- [ ] **Step 5: Use a Tamagui component to verify wiring**

Update `apps/mobile/app/index.tsx`:
```typescript
import { YStack, H2, Paragraph } from 'tamagui'

export default function Index() {
  return (
    <YStack flex={1} alignItems="center" justifyContent="center" padding="$4" gap="$3">
      <H2>LeanBuddy</H2>
      <Paragraph theme="alt2">Phase 0 — foundation in progress</Paragraph>
    </YStack>
  )
}
```

- [ ] **Step 6: Verify it renders with Tamagui styles**

Run: `pnpm dev` and reload the app.
Expected: Heading + paragraph centered. Light/dark theme respects device setting.

- [ ] **Step 7: Commit**

```bash
git add apps/mobile/ pnpm-lock.yaml
git commit -m "feat(mobile): add Tamagui styling with brand token scaffolding"
```

### Task 4: Add Biome (lint + format)

**Files:**
- Create: `biome.json`

- [ ] **Step 1: Create Biome config**

Create `biome.json` at repo root:
```json
{
  "$schema": "https://biomejs.dev/schemas/1.9.4/schema.json",
  "files": {
    "ignore": [
      "node_modules",
      ".expo",
      "dist",
      "ios/Pods",
      "android/build",
      "android/app/build",
      "supabase/.branches",
      "supabase/.temp",
      ".superpowers"
    ]
  },
  "organizeImports": { "enabled": true },
  "linter": {
    "enabled": true,
    "rules": {
      "recommended": true,
      "style": {
        "noNonNullAssertion": "warn",
        "useImportType": "error"
      },
      "suspicious": {
        "noExplicitAny": "warn"
      },
      "correctness": {
        "noUnusedImports": "error",
        "noUnusedVariables": "warn"
      }
    }
  },
  "formatter": {
    "enabled": true,
    "indentStyle": "space",
    "indentWidth": 2,
    "lineWidth": 100,
    "lineEnding": "lf"
  },
  "javascript": {
    "formatter": {
      "quoteStyle": "single",
      "semicolons": "asNeeded",
      "trailingCommas": "all"
    }
  }
}
```

- [ ] **Step 2: Run lint to baseline**

Run: `pnpm lint`
Expected: Outputs current lint state. Fix any errors that appear by running `pnpm lint:fix`.

- [ ] **Step 3: Run format**

Run: `pnpm format`
Expected: All files formatted consistently.

- [ ] **Step 4: Commit**

```bash
git add biome.json apps/mobile/
git commit -m "chore: add Biome lint+format config"
```

### Task 5: Set up `packages/shared`

**Files:**
- Create: `packages/shared/package.json`
- Create: `packages/shared/tsconfig.json`
- Create: `packages/shared/src/index.ts`
- Create: `packages/shared/src/types/database.ts` (placeholder until Supabase is up)

- [ ] **Step 1: Create the package**

Create `packages/shared/package.json`:
```json
{
  "name": "@leanbuddy/shared",
  "version": "0.0.0",
  "private": true,
  "main": "./src/index.ts",
  "types": "./src/index.ts",
  "scripts": {
    "typecheck": "tsc --noEmit",
    "test": "echo \"no tests yet\""
  },
  "devDependencies": {
    "typescript": "5.6.3"
  }
}
```

- [ ] **Step 2: TypeScript config**

Create `packages/shared/tsconfig.json`:
```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "lib": ["ESNext"],
    "outDir": "./dist",
    "noEmit": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

- [ ] **Step 3: Placeholder index + database types**

Create `packages/shared/src/index.ts`:
```typescript
export type * from './types/database'
```

Create `packages/shared/src/types/database.ts`:
```typescript
// Auto-generated by `pnpm supabase:gen-types` after Chunk 2 lands.
// Placeholder until then so packages/shared compiles.
export type Database = Record<string, never>
```

- [ ] **Step 4: Wire mobile to use shared**

Update `apps/mobile/package.json` dependencies:
```json
{
  "dependencies": {
    "@leanbuddy/shared": "workspace:*",
    ...
  }
}
```

Run: `pnpm install`

- [ ] **Step 5: Verify typecheck passes everywhere**

Run from repo root: `pnpm typecheck`
Expected: All packages pass typecheck, no errors.

- [ ] **Step 6: Commit**

```bash
git add packages/ apps/mobile/package.json pnpm-lock.yaml
git commit -m "chore: scaffold packages/shared with database types placeholder"
```

---

## Chunk 2 — Supabase schema + RLS

### Task 6: Initialize Supabase project

**Files:**
- Create: `supabase/config.toml` (auto-generated)
- Create: `supabase/seed.sql`
- Create: `supabase/functions/_shared/README.md`

- [ ] **Step 1: Initialize Supabase locally**

Run from repo root:
```bash
supabase init
```

This creates `supabase/config.toml`. Verify the file exists.

- [ ] **Step 2: Tweak config.toml for our project**

Open `supabase/config.toml` and ensure:
```toml
project_id = "leanbuddy"

[api]
enabled = true
port = 54321

[db]
port = 54322
shadow_port = 54320
major_version = 15

[studio]
enabled = true
port = 54323

[auth]
enabled = true
site_url = "leanbuddy://"
additional_redirect_urls = ["leanbuddy://auth-callback"]

[auth.external.apple]
enabled = true
client_id = "env(SUPABASE_AUTH_EXTERNAL_APPLE_CLIENT_ID)"
secret = "env(SUPABASE_AUTH_EXTERNAL_APPLE_SECRET)"

[auth.external.google]
enabled = true
client_id = "env(SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID)"
secret = "env(SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET)"
```

- [ ] **Step 3: Create empty seed file**

Create `supabase/seed.sql`:
```sql
-- Dev seed data goes here in Phase 1+ (e.g., a test user with a quest).
-- Phase 0: empty.
```

- [ ] **Step 4: Reserve folder for Edge Functions**

Create `supabase/functions/_shared/README.md`:
```markdown
# Shared Edge Function utilities

Edge Functions land starting Phase 3. This folder will host shared helpers
(persona loading, Gemini client wrapper, cost logging, `assertProTier`).

For Phase 0, this folder is empty intentionally.
```

- [ ] **Step 5: Verify Supabase starts locally**

Run: `pnpm supabase:start`
Expected: Docker spins up Postgres + Studio + Kong. CLI prints local URLs (e.g., `http://localhost:54323`). No errors.

Visit `http://localhost:54323` — Supabase Studio loads.

Run: `pnpm supabase:stop` (we'll restart in next task).

- [ ] **Step 6: Commit**

```bash
git add supabase/
git commit -m "chore(supabase): init local Supabase project with auth providers configured"
```

### Task 7: Create initial schema migration (all 20 tables)

**Files:**
- Create: `supabase/migrations/20260420000000_initial_schema.sql`

This task is large — it materializes the entire data model from spec §6 in one migration. Splitting per-table makes review harder than one well-organized file.

(Spec §6 narrative says "14 tables" but actually lists 20 once you count: users, profiles, notification_preferences, mascot_state, meals, exercises, weights, health_sync_log, daily_quests, quest_completions, streaks, streak_freeze_log, level_thresholds, mascot_chat_messages, cached_mascot_reactions, calorie_targets, weekly_insights, safety_flags, subscriptions, llm_usage_daily. Spec count statement is off — the actual list is the source of truth.)

- [ ] **Step 1: Generate the migration file**

Run from repo root:
```bash
supabase migration new initial_schema
```

This creates `supabase/migrations/<timestamp>_initial_schema.sql`. Rename it (if needed) to use date prefix `20260420000000_initial_schema.sql` so ordering is stable across devs.

- [ ] **Step 2: Write the schema SQL**

Replace contents with:

```sql
-- LeanBuddy v1 initial schema
-- Source of truth: docs/superpowers/specs/2026-04-20-leanbuddy-design.md §6

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- ===========================================================================
-- IDENTITY & PROFILE
-- ===========================================================================

CREATE TABLE public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,                                          -- NULL for Apple Hide-My-Email no-share
  email_is_relay BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  auth_provider TEXT NOT NULL CHECK (auth_provider IN ('apple', 'google')),
  region TEXT,                                         -- ISO 3166-1 alpha-2 (e.g., 'SG', 'US')
  locale TEXT NOT NULL DEFAULT 'en-US',
  timezone TEXT NOT NULL DEFAULT 'UTC',
  unit_system TEXT NOT NULL DEFAULT 'metric' CHECK (unit_system IN ('metric', 'imperial')),
  dietary_modes JSONB NOT NULL DEFAULT '[]'::jsonb,    -- e.g., ["vegetarian", "halal"]
  founder_offer_expires_at TIMESTAMPTZ                 -- 24h from install, drives onboarding pricing
);

CREATE TABLE public.profiles (
  user_id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  age INTEGER CHECK (age >= 17 AND age <= 120),
  sex TEXT CHECK (sex IN ('female', 'male', 'other')),
  height_cm NUMERIC(5,1) CHECK (height_cm > 50 AND height_cm < 250),
  goal_mode TEXT NOT NULL DEFAULT 'lose' CHECK (goal_mode IN ('lose', 'maintain')),
  goal_weight_kg NUMERIC(5,1) CHECK (goal_weight_kg > 30 AND goal_weight_kg < 300),
  activity_level INTEGER NOT NULL DEFAULT 2 CHECK (activity_level BETWEEN 1 AND 5),
  target_pace_kg_per_week NUMERIC(3,2) NOT NULL DEFAULT 0.5
    CHECK (target_pace_kg_per_week BETWEEN 0 AND 1.0),  -- spec §9.1 hard cap
  onboarded_at TIMESTAMPTZ,
  tone_preference TEXT NOT NULL DEFAULT 'balanced'
    CHECK (tone_preference IN ('gentle', 'balanced', 'blunt'))
);

CREATE TABLE public.notification_preferences (
  user_id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  push_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  quiet_hours_start TIME NOT NULL DEFAULT '22:00',
  quiet_hours_end TIME NOT NULL DEFAULT '07:00',
  max_per_day INTEGER NOT NULL DEFAULT 5 CHECK (max_per_day BETWEEN 0 AND 20),
  notif_types_enabled JSONB NOT NULL DEFAULT '{
    "streak_at_risk": true, "mia": true, "weigh_in": true, "lunch_check": true
  }'::jsonb
);

-- ===========================================================================
-- MASCOT STATE
-- ===========================================================================

CREATE TABLE public.mascot_state (
  user_id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  active_mascot_id TEXT NOT NULL DEFAULT 'bud'
    CHECK (active_mascot_id IN ('bud', 'peach', 'zen', 'mochi', 'grems')),
  level INTEGER NOT NULL DEFAULT 1 CHECK (level >= 1 AND level <= 50),
  xp INTEGER NOT NULL DEFAULT 0 CHECK (xp >= 0),
  unlocked_mascots TEXT[] NOT NULL DEFAULT ARRAY['bud', 'peach', 'zen']::TEXT[],
  unlocked_cosmetics JSONB NOT NULL DEFAULT '{}'::jsonb,
  last_switched_at TIMESTAMPTZ
);

-- ===========================================================================
-- TRACKING (append-only event log style)
-- ===========================================================================

CREATE TABLE public.meals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  logged_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  meal_type TEXT NOT NULL CHECK (meal_type IN ('breakfast', 'lunch', 'dinner', 'snack')),
  source TEXT NOT NULL CHECK (source IN ('photo', 'manual', 'recent_repeat')),
  photo_storage_path TEXT,
  food_name TEXT NOT NULL,
  calories NUMERIC(7,1) NOT NULL CHECK (calories >= 0),
  protein_g NUMERIC(6,1) NOT NULL DEFAULT 0 CHECK (protein_g >= 0),
  carbs_g NUMERIC(6,1) NOT NULL DEFAULT 0 CHECK (carbs_g >= 0),
  fat_g NUMERIC(6,1) NOT NULL DEFAULT 0 CHECK (fat_g >= 0),
  confidence NUMERIC(3,2) CHECK (confidence BETWEEN 0 AND 1),
  user_corrected BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT
);
CREATE INDEX idx_meals_user_logged ON public.meals (user_id, logged_at DESC);

CREATE TABLE public.exercises (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  logged_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  activity_type TEXT NOT NULL CHECK (
    activity_type IN ('walking', 'running', 'strength', 'yoga', 'cycling', 'hiit', 'other')
  ),
  duration_min NUMERIC(5,1) NOT NULL CHECK (duration_min > 0 AND duration_min < 1440),
  distance_km NUMERIC(6,2) CHECK (distance_km IS NULL OR distance_km >= 0),
  intensity_rpe INTEGER CHECK (intensity_rpe IS NULL OR (intensity_rpe BETWEEN 1 AND 10)),
  calories_burned NUMERIC(6,1) NOT NULL CHECK (calories_burned >= 0),
  source TEXT NOT NULL CHECK (source IN ('ai_estimate', 'manual', 'health_sync')),
  raw_input TEXT
);
CREATE INDEX idx_exercises_user_logged ON public.exercises (user_id, logged_at DESC);

CREATE TABLE public.weights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  logged_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  weight_kg NUMERIC(5,1) NOT NULL CHECK (weight_kg > 30 AND weight_kg < 300),
  source TEXT NOT NULL CHECK (source IN ('manual', 'health_sync')),
  note TEXT
);
CREATE INDEX idx_weights_user_logged ON public.weights (user_id, logged_at DESC);

CREATE TABLE public.health_sync_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  source TEXT NOT NULL CHECK (source IN ('apple_health', 'health_connect')),
  data_kind TEXT NOT NULL CHECK (data_kind IN ('steps', 'workout', 'weight')),
  external_id TEXT,                                    -- to dedup against repeated imports
  payload JSONB NOT NULL,
  UNIQUE (user_id, source, data_kind, external_id)
);

-- ===========================================================================
-- GAMIFICATION
-- ===========================================================================

CREATE TABLE public.daily_quests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  for_date DATE NOT NULL,
  quest_data JSONB NOT NULL,                           -- array of quest objects
  generated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  generated_by_model TEXT,                             -- 'flash' | 'flash-lite' | 'template'
  cost_usd_micros BIGINT NOT NULL DEFAULT 0,           -- usd_amount * 1_000_000
  UNIQUE (user_id, for_date)
);

CREATE TABLE public.quest_completions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  daily_quest_id UUID NOT NULL REFERENCES public.daily_quests(id) ON DELETE CASCADE,
  quest_id_within_set TEXT NOT NULL,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  xp_awarded INTEGER NOT NULL CHECK (xp_awarded >= 0),
  UNIQUE (daily_quest_id, quest_id_within_set)
);

CREATE TABLE public.streaks (
  user_id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  current_streak_days INTEGER NOT NULL DEFAULT 0 CHECK (current_streak_days >= 0),
  longest_streak_days INTEGER NOT NULL DEFAULT 0 CHECK (longest_streak_days >= 0),
  last_qualifying_day DATE,
  freezes_remaining INTEGER NOT NULL DEFAULT 1 CHECK (freezes_remaining >= 0)
);

CREATE TABLE public.streak_freeze_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  used_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reason TEXT NOT NULL CHECK (reason IN ('manual', 'auto_travel'))
);

CREATE TABLE public.level_thresholds (
  level INTEGER PRIMARY KEY CHECK (level >= 1 AND level <= 50),
  xp_required INTEGER NOT NULL CHECK (xp_required >= 0)
);

-- ===========================================================================
-- AI / CHAT
-- ===========================================================================

CREATE TABLE public.mascot_chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  mascot_id TEXT NOT NULL CHECK (mascot_id IN ('bud', 'peach', 'zen', 'mochi', 'grems')),
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  triggered_wisdom_mode BOOLEAN NOT NULL DEFAULT FALSE,
  model_used TEXT,                                     -- e.g., 'gemini-flash'
  cost_usd_micros BIGINT NOT NULL DEFAULT 0
);
CREATE INDEX idx_chat_user_mascot_created
  ON public.mascot_chat_messages (user_id, mascot_id, created_at DESC);

CREATE TABLE public.cached_mascot_reactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type TEXT NOT NULL,
  mascot_id TEXT NOT NULL CHECK (mascot_id IN ('bud', 'peach', 'zen', 'mochi', 'grems')),
  persona_seed TEXT NOT NULL,
  response_text TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_cached_reactions_lookup
  ON public.cached_mascot_reactions (event_type, mascot_id, persona_seed, created_at DESC);

-- ===========================================================================
-- HEALTH & MATH
-- ===========================================================================

CREATE TABLE public.calorie_targets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  effective_from TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  daily_calories INTEGER NOT NULL CHECK (daily_calories >= 1200), -- spec §9.1 hard floor
  daily_protein_g INTEGER NOT NULL CHECK (daily_protein_g >= 0),
  daily_carbs_g INTEGER NOT NULL CHECK (daily_carbs_g >= 0),
  daily_fat_g INTEGER NOT NULL CHECK (daily_fat_g >= 0),
  recalc_reason TEXT NOT NULL CHECK (
    recalc_reason IN ('initial', 'weight_change', 'plateau_adjustment', 'goal_change')
  )
);
CREATE INDEX idx_calorie_targets_user_effective
  ON public.calorie_targets (user_id, effective_from DESC);

CREATE TABLE public.weekly_insights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  week_starting DATE NOT NULL,
  summary_text TEXT NOT NULL,
  metrics JSONB NOT NULL,                              -- avg weight, calories, plateau_detected, etc.
  model_used TEXT NOT NULL,
  cost_usd_micros BIGINT NOT NULL DEFAULT 0,
  UNIQUE (user_id, week_starting)
);

-- ===========================================================================
-- SAFETY
-- ===========================================================================

CREATE TABLE public.safety_flags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  flag_type TEXT NOT NULL CHECK (flag_type IN (
    'very_low_calories',
    'rapid_weight_loss',
    'extreme_exercise',
    'ed_keyword_detected'
  )),
  triggered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  acknowledged_at TIMESTAMPTZ,
  resources_shown BOOLEAN NOT NULL DEFAULT FALSE
);
CREATE INDEX idx_safety_flags_user_triggered
  ON public.safety_flags (user_id, triggered_at DESC);

-- ===========================================================================
-- BILLING & COST
-- ===========================================================================

CREATE TABLE public.subscriptions (
  user_id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  tier TEXT NOT NULL DEFAULT 'free' CHECK (tier IN ('free', 'pro_trial', 'pro')),
  expires_at TIMESTAMPTZ,
  revenue_cat_id TEXT,
  region_pricing_tier TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.llm_usage_daily (
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  day DATE NOT NULL,
  total_cost_micros BIGINT NOT NULL DEFAULT 0,
  call_count INTEGER NOT NULL DEFAULT 0,
  breakdown_by_model JSONB NOT NULL DEFAULT '{}'::jsonb,
  PRIMARY KEY (user_id, day)
);
CREATE INDEX idx_llm_usage_day ON public.llm_usage_daily (day, user_id);

-- ===========================================================================
-- SEED level_thresholds (XP per level — exponential-ish curve)
-- ===========================================================================
INSERT INTO public.level_thresholds (level, xp_required)
SELECT lvl, (50 * lvl * lvl)::INTEGER  -- level 1 = 50, level 10 = 5000, level 50 = 125000
FROM generate_series(1, 50) AS lvl;
```

- [ ] **Step 3: Apply migration locally**

Run from repo root:
```bash
pnpm supabase:start
supabase db reset
```

Expected: `db reset` re-runs all migrations cleanly. CLI shows no errors. Tables visible at http://localhost:54323 → Table editor.

- [ ] **Step 4: Generate types from local schema**

Run: `pnpm supabase:gen-types`
Expected: `packages/shared/src/types/database.ts` is overwritten with the generated TypeScript types for all 20 tables.

- [ ] **Step 5: Verify types compile**

Run: `pnpm typecheck`
Expected: All packages still pass.

- [ ] **Step 6: Commit**

```bash
git add supabase/migrations/ packages/shared/src/types/
git commit -m "feat(supabase): create initial schema with all 20 v1 tables"
```

### Task 8: Create RLS policies migration

**Files:**
- Create: `supabase/migrations/20260420000001_rls_policies.sql`

- [ ] **Step 1: Generate migration**

Run: `supabase migration new rls_policies`
Rename if needed for date prefix.

- [ ] **Step 2: Write the policies**

Replace contents with:

```sql
-- Row Level Security policies for LeanBuddy v1
-- Pattern: every table has RLS enabled; users can only access their own rows.
-- Service role (used by Edge Functions in Phase 3+) bypasses RLS automatically.

-- Helper: most tables key off user_id directly. Two tables (quest_completions and
-- streak_freeze_log) reference user_id via parent or owned implicitly — handled
-- below.

-- ---------------------------------------------------------------------------
-- ENABLE RLS on every public table
-- ---------------------------------------------------------------------------
ALTER TABLE public.users                     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_preferences  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mascot_state              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meals                     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exercises                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weights                   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.health_sync_log           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_quests              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quest_completions         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.streaks                   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.streak_freeze_log         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.level_thresholds          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mascot_chat_messages      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cached_mascot_reactions   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.calorie_targets           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_insights           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.safety_flags              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.llm_usage_daily           ENABLE ROW LEVEL SECURITY;

-- ---------------------------------------------------------------------------
-- Direct-user-id tables: SELECT/INSERT/UPDATE/DELETE only own rows
-- ---------------------------------------------------------------------------

-- A reusable function would be cleaner, but Supabase docs recommend explicit
-- policies for clarity in audits.

-- users
CREATE POLICY users_select_own ON public.users
  FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY users_insert_own ON public.users
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY users_update_own ON public.users
  FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE POLICY users_delete_own ON public.users
  FOR DELETE TO authenticated USING (auth.uid() = id);

-- profiles
CREATE POLICY profiles_select_own ON public.profiles
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY profiles_insert_own ON public.profiles
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY profiles_update_own ON public.profiles
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY profiles_delete_own ON public.profiles
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- The same 4-policy pattern repeats for each user-keyed table. Generated below
-- via DO block to keep this migration auditable but compact.
DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'notification_preferences', 'mascot_state', 'meals', 'exercises', 'weights',
    'health_sync_log', 'daily_quests', 'streaks', 'streak_freeze_log',
    'mascot_chat_messages', 'calorie_targets', 'weekly_insights',
    'safety_flags', 'subscriptions', 'llm_usage_daily'
  ]
  LOOP
    EXECUTE format(
      'CREATE POLICY %1$s_select_own ON public.%1$s
         FOR SELECT TO authenticated USING (auth.uid() = user_id);',
      t
    );
    EXECUTE format(
      'CREATE POLICY %1$s_insert_own ON public.%1$s
         FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);',
      t
    );
    EXECUTE format(
      'CREATE POLICY %1$s_update_own ON public.%1$s
         FOR UPDATE TO authenticated
           USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);',
      t
    );
    EXECUTE format(
      'CREATE POLICY %1$s_delete_own ON public.%1$s
         FOR DELETE TO authenticated USING (auth.uid() = user_id);',
      t
    );
  END LOOP;
END;
$$;

-- ---------------------------------------------------------------------------
-- quest_completions: indirect — user owns parent daily_quest
-- ---------------------------------------------------------------------------
CREATE POLICY quest_completions_select_own ON public.quest_completions
  FOR SELECT TO authenticated USING (
    EXISTS (
      SELECT 1 FROM public.daily_quests dq
      WHERE dq.id = quest_completions.daily_quest_id AND dq.user_id = auth.uid()
    )
  );
CREATE POLICY quest_completions_insert_own ON public.quest_completions
  FOR INSERT TO authenticated WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.daily_quests dq
      WHERE dq.id = quest_completions.daily_quest_id AND dq.user_id = auth.uid()
    )
  );
CREATE POLICY quest_completions_delete_own ON public.quest_completions
  FOR DELETE TO authenticated USING (
    EXISTS (
      SELECT 1 FROM public.daily_quests dq
      WHERE dq.id = quest_completions.daily_quest_id AND dq.user_id = auth.uid()
    )
  );

-- ---------------------------------------------------------------------------
-- level_thresholds: read-only reference data for everyone
-- cached_mascot_reactions: read-only for everyone (server writes via service role)
-- ---------------------------------------------------------------------------
CREATE POLICY level_thresholds_select_all ON public.level_thresholds
  FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY cached_mascot_reactions_select_all ON public.cached_mascot_reactions
  FOR SELECT TO authenticated USING (TRUE);
```

- [ ] **Step 3: Append a `handle_new_user()` trigger to seed companion tables on signup**

This fixes a gap: when Supabase Auth creates a new `auth.users` row, our `public.users` row needs to be created (currently done client-side in auth flow Task 13/14, but that's race-prone if the client crashes after auth but before the row write). Better: a Postgres trigger handles it server-side, and seeds the companion tables (`mascot_state`, `streaks`, `subscriptions`, `notification_preferences`) so cron jobs and future RLS policies have rows to operate on.

Append to the same `20260420000001_rls_policies.sql` migration (after the policies):

```sql
-- ---------------------------------------------------------------------------
-- handle_new_user trigger: seeds public.users + companion rows on signup.
-- Client-side upsert in auth flow remains as a defense-in-depth + provides
-- email_is_relay flag (which the trigger can't infer from auth.users alone).
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Insert the public.users shadow row (idempotent). The client-side upsert
  -- (in auth.ts) corrects auth_provider after sign-in completes; this trigger
  -- just ensures a row exists so companion-table seeds below succeed even
  -- when the client crashes between auth and the upsert.
  -- Note: CHECK constraint allows only 'apple'/'google'. We default to 'apple'
  -- when the provider isn't one of those (e.g., email/password test users
  -- created in Supabase Studio register as provider='email').
  INSERT INTO public.users (id, email, auth_provider)
  VALUES (
    NEW.id,
    NEW.email,
    CASE
      WHEN NEW.raw_app_meta_data->>'provider' IN ('apple', 'google')
        THEN NEW.raw_app_meta_data->>'provider'
      ELSE 'apple'
    END
  )
  ON CONFLICT (id) DO NOTHING;

  -- Seed companion tables.
  INSERT INTO public.mascot_state (user_id) VALUES (NEW.id) ON CONFLICT DO NOTHING;
  INSERT INTO public.streaks (user_id) VALUES (NEW.id) ON CONFLICT DO NOTHING;
  INSERT INTO public.subscriptions (user_id, tier) VALUES (NEW.id, 'free') ON CONFLICT DO NOTHING;
  INSERT INTO public.notification_preferences (user_id) VALUES (NEW.id) ON CONFLICT DO NOTHING;

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
```

- [ ] **Step 4: Apply and re-test**

Run: `supabase db reset`
Expected: Both migrations apply cleanly. Trigger registered.

- [ ] **Step 5: Smoke check via Supabase Studio**

Open http://localhost:54323 → Authentication → Add user (any email/password). Note the UUID.

In SQL Editor (as service role / admin):
```sql
SELECT * FROM public.users WHERE id = '<UUID>';
SELECT * FROM public.mascot_state WHERE user_id = '<UUID>';
SELECT * FROM public.streaks WHERE user_id = '<UUID>';
SELECT * FROM public.subscriptions WHERE user_id = '<UUID>';
SELECT * FROM public.notification_preferences WHERE user_id = '<UUID>';
```
Expected: 1 row in each (trigger fired).

`SELECT * FROM public.level_thresholds;` — should return 50 rows (seed data from migration 1).

(RLS cross-user verification deferred to Task 23 Step 6 with real auth — local Supabase Studio's user impersonation is awkward for this.)

- [ ] **Step 6: Commit**

```bash
git add supabase/migrations/
git commit -m "feat(supabase): add RLS policies + handle_new_user trigger seeding companion tables"
```

### Task 9: Create pure-SQL pg_cron jobs migration

**Files:**
- Create: `supabase/migrations/20260420000002_pg_cron_jobs.sql`

These are the 3 pure-SQL cron jobs from spec §4 — they run without any Edge Function involvement. (Edge Function-invoking crons land in Phase 3+.)

- [ ] **Step 1: Generate migration**

Run: `supabase migration new pg_cron_jobs`

- [ ] **Step 2: Write the cron schedules**

Replace contents with:

```sql
-- Pure-SQL pg_cron jobs from spec §4.
-- Edge-Function-invoking crons (e.g., generate-daily-quests, weekly-insight)
-- are scheduled in Phase 3+ when those functions exist.

-- ---------------------------------------------------------------------------
-- Demote expired Pro trials to free.
-- Runs nightly at 03:00 UTC (off-peak across Asia + Americas).
-- ---------------------------------------------------------------------------
SELECT cron.schedule(
  'demote_expired_pro_trials',
  '0 3 * * *',
  $$
    UPDATE public.subscriptions
       SET tier = 'free', updated_at = NOW()
     WHERE tier = 'pro_trial'
       AND expires_at IS NOT NULL
       AND expires_at < NOW();
  $$
);

-- ---------------------------------------------------------------------------
-- Refill monthly streak freezes (free: 1, Pro: 3).
-- Runs at 00:05 UTC on the 1st of each month.
-- ---------------------------------------------------------------------------
SELECT cron.schedule(
  'refill_monthly_streak_freezes',
  '5 0 1 * *',
  $$
    UPDATE public.streaks s
       SET freezes_remaining = CASE
         WHEN sub.tier IN ('pro', 'pro_trial')
              AND (sub.expires_at IS NULL OR sub.expires_at > NOW())
         THEN 3
         ELSE GREATEST(s.freezes_remaining, 1)
       END
      FROM public.subscriptions sub
     WHERE sub.user_id = s.user_id;
  $$
);

-- ---------------------------------------------------------------------------
-- Roll up llm_usage_daily — guarantees a row per active user per day even if
-- no LLM call landed (so dashboard queries don't have NULL gaps).
-- Runs daily at 02:55 UTC (just before demote job above).
-- Phase 0: this is a no-op since no LLM calls land yet. Real workload begins
-- Phase 3.
-- ---------------------------------------------------------------------------
SELECT cron.schedule(
  'roll_up_llm_usage',
  '55 2 * * *',
  $$
    INSERT INTO public.llm_usage_daily (user_id, day, total_cost_micros, call_count)
    SELECT u.id, (NOW() - INTERVAL '1 day')::DATE, 0, 0
      FROM public.users u
     WHERE NOT EXISTS (
       SELECT 1 FROM public.llm_usage_daily lud
        WHERE lud.user_id = u.id AND lud.day = (NOW() - INTERVAL '1 day')::DATE
     )
    ON CONFLICT (user_id, day) DO NOTHING;
  $$
);
```

- [ ] **Step 3: Apply migration**

Run: `supabase db reset`
Expected: All 3 migrations apply. Last one schedules cron jobs.

- [ ] **Step 4: Verify cron jobs registered**

In Supabase Studio SQL editor:
```sql
SELECT jobname, schedule, command FROM cron.job;
```
Expected: 3 rows showing the jobs above.

- [ ] **Step 5: Commit**

```bash
git add supabase/migrations/
git commit -m "feat(supabase): schedule 3 pure-SQL pg_cron jobs (demote, refill, rollup)"
```

### Task 10: Re-generate database types and verify

- [ ] **Step 1: Re-generate**

Run: `pnpm supabase:gen-types`

- [ ] **Step 2: Verify types compile across packages**

Run: `pnpm typecheck`
Expected: All packages pass; the generated types include all 20 tables.

- [ ] **Step 3: Commit**

```bash
git add packages/shared/src/types/database.ts
git commit -m "chore(shared): regenerate database types after schema migrations"
```

---

## Chunk 3 — Auth flow (Apple + Google sign-in)

### Task 10.5: Configure Vitest for React Native testing

**Why this exists:** Vitest defaults to Node environment and can't resolve `react-native` imports. We need to explicitly mock RN modules and use a happy-dom environment for component tests. Without this, `pnpm test` will fail in CI on the first PR.

**Files:**
- Create: `apps/mobile/vitest.config.ts`
- Create: `apps/mobile/tests/setup.ts`
- Modify: `apps/mobile/package.json` (devDependencies)

**Approach:** Phase 0's test surface is *only* hook + pure-logic tests (env validator, useSession). These don't need a native renderer. We use `@testing-library/react` (DOM-based, works under happy-dom) for hook tests. Component tests against real RN are deferred to Phase 1+ when there's actual UI to test, and will use Maestro for E2E + a heavier setup at that point.

This keeps Phase 0 simple and avoids the trap of stubbing `react-native` so much that `@testing-library/react-native` can't function.

- [ ] **Step 1: Install test dependencies**

Run from `apps/mobile`:
```bash
pnpm add -D happy-dom @testing-library/react @types/react-dom react-dom
```

- [ ] **Step 2: Create vitest config**

Create `apps/mobile/vitest.config.ts`:
```typescript
import { defineConfig } from 'vitest/config'
import path from 'node:path'

export default defineConfig({
  test: {
    environment: 'happy-dom',
    globals: true,
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.test.{ts,tsx}'],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      // Mock native-only modules so hooks that *import* them indirectly don't crash on load.
      // Hooks themselves are tested with @testing-library/react under happy-dom.
      'react-native': path.resolve(__dirname, './tests/mocks/react-native.ts'),
      'expo-apple-authentication': path.resolve(__dirname, './tests/mocks/expo-apple-authentication.ts'),
      '@react-native-google-signin/google-signin': path.resolve(__dirname, './tests/mocks/google-signin.ts'),
      '@react-native-async-storage/async-storage': path.resolve(__dirname, './tests/mocks/async-storage.ts'),
    },
  },
})
```

- [ ] **Step 3: Create setup file**

Create `apps/mobile/tests/setup.ts`:
```typescript
// happy-dom env auto-loaded by vitest config. Add custom matchers here if needed.
```

- [ ] **Step 4: Create mock files**

Create `apps/mobile/tests/mocks/react-native.ts`:
```typescript
// Minimal RN surface stub. Hooks under test don't render — they only need
// the module to resolve cleanly at import time.
export const Platform = {
  OS: 'ios',
  select: <T>(o: { ios?: T; android?: T; default?: T }) => o.ios ?? o.default,
}
export const useColorScheme = () => 'light' as const
```

Create `apps/mobile/tests/mocks/expo-apple-authentication.ts`:
```typescript
export const AppleAuthenticationScope = { FULL_NAME: 0, EMAIL: 1 }
export const AppleAuthenticationButtonType = { SIGN_IN: 0 }
export const AppleAuthenticationButtonStyle = { BLACK: 0 }
export const signInAsync = async () => ({
  identityToken: 'mock-token',
  email: 'mock@example.com',
  fullName: { givenName: 'Mock' },
})
export const AppleAuthenticationButton = () => null
```

Create `apps/mobile/tests/mocks/google-signin.ts`:
```typescript
export const GoogleSignin = {
  configure: () => undefined,
  hasPlayServices: async () => true,
  signIn: async () => ({ type: 'success', data: { idToken: 'mock-id-token' } }),
}
export const statusCodes = { SIGN_IN_CANCELLED: 'cancelled' }
export const isErrorWithCode = (e: unknown): e is { code: string } =>
  typeof e === 'object' && e !== null && 'code' in e
```

Create `apps/mobile/tests/mocks/async-storage.ts`:
```typescript
const store = new Map<string, string>()
export default {
  getItem: async (k: string) => store.get(k) ?? null,
  setItem: async (k: string, v: string) => { store.set(k, v) },
  removeItem: async (k: string) => { store.delete(k) },
  clear: async () => { store.clear() },
}
```

- [ ] **Step 5: Verify config loads (no tests yet — that's Task 11)**

Run from `apps/mobile`: `pnpm test`
Expected: "No test files found, exiting with code 0" or similar — confirms Vitest itself runs.

- [ ] **Step 6: Commit**

```bash
git add apps/mobile/ pnpm-lock.yaml
git commit -m "chore(mobile): configure Vitest with happy-dom + @testing-library/react for hook tests"
```

---

### Task 11: Wire Supabase client + env validation

**Files:**
- Create: `apps/mobile/src/lib/env.ts`
- Create: `apps/mobile/src/lib/supabase.ts`
- Create: `apps/mobile/tests/lib/env.test.ts`

- [ ] **Step 1: Install Supabase JS client + storage**

Run from `apps/mobile`:
```bash
pnpm add @supabase/supabase-js @react-native-async-storage/async-storage
```

(Note: `expo-secure-store` was considered for token storage but `AsyncStorage` is what `@supabase/supabase-js` natively expects. Skipping secure-store keeps Phase 0 simple — Phase 4+ can revisit if RevenueCat receipts or other secrets need iOS Keychain / Android Keystore.)

- [ ] **Step 2: Write the failing test for env validation**

Create `apps/mobile/tests/lib/env.test.ts`:
```typescript
import { describe, it, expect, beforeEach, vi } from 'vitest'

describe('env', () => {
  beforeEach(() => {
    vi.resetModules()
  })

  it('throws when EXPO_PUBLIC_SUPABASE_URL is missing', async () => {
    process.env.EXPO_PUBLIC_SUPABASE_URL = ''
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'anon-key'
    await expect(import('../../src/lib/env')).rejects.toThrow(
      /EXPO_PUBLIC_SUPABASE_URL/,
    )
  })

  it('throws when EXPO_PUBLIC_SUPABASE_ANON_KEY is missing', async () => {
    process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://example.supabase.co'
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = ''
    await expect(import('../../src/lib/env')).rejects.toThrow(
      /EXPO_PUBLIC_SUPABASE_ANON_KEY/,
    )
  })

  it('returns parsed env when all required vars are present', async () => {
    process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://example.supabase.co'
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'anon-key'
    const { env } = await import('../../src/lib/env')
    expect(env.SUPABASE_URL).toBe('https://example.supabase.co')
    expect(env.SUPABASE_ANON_KEY).toBe('anon-key')
  })
})
```

- [ ] **Step 3: Run test to verify it fails**

Run: `pnpm test`
Expected: FAIL with "Cannot find module '../../src/lib/env'".

- [ ] **Step 4: Implement env.ts**

Create `apps/mobile/src/lib/env.ts`:
```typescript
function required(name: string, value: string | undefined): string {
  if (!value || value.trim() === '') {
    throw new Error(`Missing required env var: ${name}`)
  }
  return value
}

export const env = {
  SUPABASE_URL: required('EXPO_PUBLIC_SUPABASE_URL', process.env.EXPO_PUBLIC_SUPABASE_URL),
  SUPABASE_ANON_KEY: required(
    'EXPO_PUBLIC_SUPABASE_ANON_KEY',
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
  ),
  GOOGLE_WEB_CLIENT_ID: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? '',
  GOOGLE_IOS_CLIENT_ID: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ?? '',
  SENTRY_DSN: process.env.EXPO_PUBLIC_SENTRY_DSN ?? '',
  POSTHOG_KEY: process.env.EXPO_PUBLIC_POSTHOG_KEY ?? '',
  POSTHOG_HOST: process.env.EXPO_PUBLIC_POSTHOG_HOST ?? 'https://us.i.posthog.com',
} as const
```

- [ ] **Step 5: Verify the test passes**

Run: `pnpm test`
Expected: All 3 env tests PASS.

- [ ] **Step 6: Implement Supabase client**

Create `apps/mobile/src/lib/supabase.ts`:
```typescript
import 'react-native-url-polyfill/auto'
import { createClient } from '@supabase/supabase-js'
import AsyncStorage from '@react-native-async-storage/async-storage'
import type { Database } from '@leanbuddy/shared'
import { env } from './env'

export const supabase = createClient<Database>(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
})
```

- [ ] **Step 7: Install URL polyfill**

Run from `apps/mobile`: `pnpm add react-native-url-polyfill`

- [ ] **Step 8: Verify typecheck**

Run from repo root: `pnpm typecheck`
Expected: PASS.

- [ ] **Step 9: Commit**

```bash
git add apps/mobile/
git commit -m "feat(mobile): add typed env loader and Supabase client"
```

### Task 12: Create useSession hook

**Files:**
- Create: `apps/mobile/src/hooks/useSession.ts`
- Create: `apps/mobile/tests/hooks/useSession.test.tsx`

- [ ] **Step 1: Write the failing test**

Create `apps/mobile/tests/hooks/useSession.test.tsx`:
```typescript
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'

const mockGetSession = vi.fn()
const mockOnAuthStateChange = vi.fn()
let authStateCallback: ((event: string, session: unknown) => void) | null = null

vi.mock('../../src/lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: () => mockGetSession(),
      onAuthStateChange: (cb: (event: string, session: unknown) => void) => {
        authStateCallback = cb
        mockOnAuthStateChange(cb)
        return { data: { subscription: { unsubscribe: vi.fn() } } }
      },
    },
  },
}))

describe('useSession', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    authStateCallback = null
  })

  it('returns loading=true initially', async () => {
    mockGetSession.mockResolvedValueOnce({ data: { session: null }, error: null })
    const { useSession } = await import('../../src/hooks/useSession')
    const { result } = renderHook(() => useSession())
    expect(result.current.loading).toBe(true)
    expect(result.current.session).toBe(null)
  })

  it('returns session after getSession resolves', async () => {
    const fakeSession = { user: { id: 'u1' } } as never
    mockGetSession.mockResolvedValueOnce({ data: { session: fakeSession }, error: null })
    const { useSession } = await import('../../src/hooks/useSession')
    const { result } = renderHook(() => useSession())
    await waitFor(() => {
      expect(result.current.loading).toBe(false)
    })
    expect(result.current.session).toEqual(fakeSession)
  })

  it('updates session on auth state change events', async () => {
    mockGetSession.mockResolvedValueOnce({ data: { session: null }, error: null })
    const { useSession } = await import('../../src/hooks/useSession')
    const { result } = renderHook(() => useSession())
    await waitFor(() => expect(result.current.loading).toBe(false))

    const newSession = { user: { id: 'u2' } } as never
    authStateCallback?.('SIGNED_IN', newSession)
    await waitFor(() => {
      expect(result.current.session).toEqual(newSession)
    })
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test`
Expected: FAIL with "Cannot find module".

- [ ] **Step 3: Implement useSession**

Create `apps/mobile/src/hooks/useSession.ts`:
```typescript
import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'

export interface UseSessionResult {
  session: Session | null
  loading: boolean
}

export function useSession(): UseSessionResult {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return
      setSession(data.session)
      setLoading(false)
    })

    const { data: sub } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (!mounted) return
      setSession(newSession)
      setLoading(false)
    })

    return () => {
      mounted = false
      sub.subscription.unsubscribe()
    }
  }, [])

  return { session, loading }
}
```

- [ ] **Step 4: Run tests**

Run: `pnpm test`
Expected: All useSession tests PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/mobile/
git commit -m "feat(mobile): add useSession hook with reactive auth state"
```

### Task 13: Implement Apple Sign-In

**Files:**
- Create: `apps/mobile/src/lib/auth/apple.ts`
- Create: `apps/mobile/src/lib/auth/index.ts`

- [ ] **Step 1: Install expo-apple-authentication**

Run: `npx expo install expo-apple-authentication`

- [ ] **Step 2: Implement Apple sign-in**

Create `apps/mobile/src/lib/auth/apple.ts`:
```typescript
import * as AppleAuthentication from 'expo-apple-authentication'
import { Platform } from 'react-native'
import { supabase } from '../supabase'

export interface AppleSignInResult {
  ok: boolean
  error?: string
}

export async function signInWithApple(): Promise<AppleSignInResult> {
  if (Platform.OS !== 'ios') {
    return { ok: false, error: 'Apple Sign-In only available on iOS' }
  }

  try {
    const credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
    })

    if (!credential.identityToken) {
      return { ok: false, error: 'No identity token returned by Apple' }
    }

    const { error } = await supabase.auth.signInWithIdToken({
      provider: 'apple',
      token: credential.identityToken,
    })

    if (error) return { ok: false, error: error.message }

    // Insert public.users row (idempotent — onConflict ignored).
    // Email may be a relay address or null (Apple "Hide My Email").
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      const isRelay = user.email?.includes('@privaterelay.appleid.com') ?? false
      const { error: profileError } = await supabase
        .from('users')
        .upsert(
          {
            id: user.id,
            email: user.email ?? null,
            email_is_relay: isRelay,
            auth_provider: 'apple',
          },
          { onConflict: 'id' },
        )
      if (profileError) console.warn('users row upsert failed', profileError)
    }

    return { ok: true }
  } catch (e) {
    if (e instanceof Error && e.message.includes('canceled')) {
      return { ok: false, error: 'User canceled' }
    }
    return { ok: false, error: e instanceof Error ? e.message : 'Unknown error' }
  }
}
```

- [ ] **Step 3: Create a stub for Google sign-in (will be filled in Task 14)**

To keep the auth barrel typecheck-green now (so this commit doesn't break CI), create a stub `google.ts` that compiles but does nothing useful yet.

Create `apps/mobile/src/lib/auth/google.ts`:
```typescript
// Stub — real implementation lands in Task 14.
export interface GoogleSignInResult {
  ok: boolean
  error?: string
}
export async function signInWithGoogle(): Promise<GoogleSignInResult> {
  return { ok: false, error: 'Google sign-in not yet implemented (Task 14)' }
}
```

- [ ] **Step 4: Create the auth barrel**

Create `apps/mobile/src/lib/auth/index.ts`:
```typescript
export { signInWithApple } from './apple'
export { signInWithGoogle } from './google'

import { supabase } from '../supabase'

export async function signOut(): Promise<void> {
  await supabase.auth.signOut()
}
```

- [ ] **Step 5: Verify typecheck**

Run: `pnpm typecheck`
Expected: PASS — Apple sign-in works, Google is stubbed.

- [ ] **Step 6: Commit**

```bash
git add apps/mobile/
git commit -m "feat(mobile): implement Apple Sign-In + stub Google for auth barrel"
```

### Task 14: Implement Google Sign-In (replace stub from Task 13)

**Files:**
- Modify: `apps/mobile/src/lib/auth/google.ts` (replace stub from Task 13)

- [ ] **Step 1: Install Google Sign-In**

Run from `apps/mobile`:
```bash
pnpm add @react-native-google-signin/google-signin
```

- [ ] **Step 2: Implement Google sign-in**

Replace `apps/mobile/src/lib/auth/google.ts` (overwriting the Task 13 stub):
```typescript
import {
  GoogleSignin,
  statusCodes,
  isErrorWithCode,
} from '@react-native-google-signin/google-signin'
import { supabase } from '../supabase'
import { env } from '../env'

let configured = false

function configure() {
  if (configured) return
  GoogleSignin.configure({
    webClientId: env.GOOGLE_WEB_CLIENT_ID,
    iosClientId: env.GOOGLE_IOS_CLIENT_ID,
  })
  configured = true
}

export interface GoogleSignInResult {
  ok: boolean
  error?: string
}

export async function signInWithGoogle(): Promise<GoogleSignInResult> {
  try {
    configure()
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true })
    const result = await GoogleSignin.signIn()

    if (result.type !== 'success') {
      return { ok: false, error: 'User canceled' }
    }
    const idToken = result.data.idToken
    if (!idToken) {
      return { ok: false, error: 'No idToken returned by Google' }
    }

    const { error } = await supabase.auth.signInWithIdToken({
      provider: 'google',
      token: idToken,
    })
    if (error) return { ok: false, error: error.message }

    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      const { error: profileError } = await supabase
        .from('users')
        .upsert(
          {
            id: user.id,
            email: user.email ?? null,
            email_is_relay: false,
            auth_provider: 'google',
          },
          { onConflict: 'id' },
        )
      if (profileError) console.warn('users row upsert failed', profileError)
    }

    return { ok: true }
  } catch (e) {
    if (isErrorWithCode(e) && e.code === statusCodes.SIGN_IN_CANCELLED) {
      return { ok: false, error: 'User canceled' }
    }
    return { ok: false, error: e instanceof Error ? e.message : 'Unknown error' }
  }
}
```

- [ ] **Step 3: Verify typecheck**

Run: `pnpm typecheck`
Expected: PASS now.

- [ ] **Step 4: Commit**

```bash
git add apps/mobile/ pnpm-lock.yaml
git commit -m "feat(mobile): implement Google Sign-In with users row upsert"
```

### Task 15: Build sign-in screens with Expo Router

**Files:**
- Create: `apps/mobile/app/(auth)/_layout.tsx`
- Create: `apps/mobile/app/(auth)/welcome.tsx`
- Create: `apps/mobile/app/(auth)/sign-in.tsx`
- Create: `apps/mobile/app/(app)/_layout.tsx`
- Create: `apps/mobile/app/(app)/index.tsx`
- Modify: `apps/mobile/app/_layout.tsx`
- Modify: `apps/mobile/app/index.tsx` (rewritten as session-aware redirect)

- [ ] **Step 1: Auth group layout**

Create `apps/mobile/app/(auth)/_layout.tsx`:
```typescript
import { Stack, Redirect } from 'expo-router'
import { useSession } from '@/hooks/useSession'
import { Spinner, YStack } from 'tamagui'

export default function AuthLayout() {
  const { session, loading } = useSession()
  if (loading) {
    return (
      <YStack flex={1} alignItems="center" justifyContent="center">
        <Spinner />
      </YStack>
    )
  }
  if (session) return <Redirect href="/(app)" />
  return <Stack screenOptions={{ headerShown: false }} />
}
```

- [ ] **Step 2: Welcome screen**

Create `apps/mobile/app/(auth)/welcome.tsx`:
```typescript
import { Link } from 'expo-router'
import { Button, H1, Paragraph, YStack } from 'tamagui'

export default function Welcome() {
  return (
    <YStack flex={1} padding="$6" gap="$4" justifyContent="center" alignItems="center">
      <H1>LeanBuddy</H1>
      <Paragraph theme="alt2" textAlign="center">
        Your AI buddy for losing weight without losing your mind.
      </Paragraph>
      <Link href="/(auth)/sign-in" asChild>
        <Button size="$5" theme="active" marginTop="$4">
          Get started
        </Button>
      </Link>
    </YStack>
  )
}
```

- [ ] **Step 3: Sign-in screen**

Create `apps/mobile/app/(auth)/sign-in.tsx`:
```typescript
import { useState } from 'react'
import { Platform } from 'react-native'
import { Button, H2, Paragraph, YStack } from 'tamagui'
import * as AppleAuthentication from 'expo-apple-authentication'
import { signInWithApple, signInWithGoogle } from '@/lib/auth'

export default function SignIn() {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  const handle = async (provider: 'apple' | 'google') => {
    setErr(null)
    setBusy(true)
    const fn = provider === 'apple' ? signInWithApple : signInWithGoogle
    const res = await fn()
    setBusy(false)
    if (!res.ok && res.error !== 'User canceled') setErr(res.error ?? 'Sign-in failed')
  }

  return (
    <YStack flex={1} padding="$6" gap="$4" justifyContent="center">
      <H2>Sign in</H2>
      <Paragraph theme="alt2">No password. We'll never spam you.</Paragraph>
      {Platform.OS === 'ios' && (
        <AppleAuthentication.AppleAuthenticationButton
          buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
          buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
          cornerRadius={8}
          style={{ height: 48 }}
          onPress={() => handle('apple')}
        />
      )}
      <Button size="$5" disabled={busy} onPress={() => handle('google')}>
        Continue with Google
      </Button>
      {err && (
        <Paragraph theme="red" textAlign="center">
          {err}
        </Paragraph>
      )}
    </YStack>
  )
}
```

- [ ] **Step 4: App (authenticated) group layout**

Create `apps/mobile/app/(app)/_layout.tsx`:
```typescript
import { Stack, Redirect } from 'expo-router'
import { useSession } from '@/hooks/useSession'
import { Spinner, YStack } from 'tamagui'

export default function AppLayout() {
  const { session, loading } = useSession()
  if (loading) {
    return (
      <YStack flex={1} alignItems="center" justifyContent="center">
        <Spinner />
      </YStack>
    )
  }
  if (!session) return <Redirect href="/(auth)/welcome" />
  return <Stack screenOptions={{ headerShown: false }} />
}
```

- [ ] **Step 5: Authenticated home stub**

Create `apps/mobile/app/(app)/index.tsx`:
```typescript
import { Button, H2, Paragraph, YStack } from 'tamagui'
import { useSession } from '@/hooks/useSession'
import { signOut } from '@/lib/auth'

export default function Home() {
  const { session } = useSession()
  const name = session?.user.user_metadata?.full_name ?? session?.user.email ?? 'friend'
  return (
    <YStack flex={1} padding="$6" gap="$4" justifyContent="center" alignItems="center">
      <H2>Welcome, {name}</H2>
      <Paragraph theme="alt2">Phase 0 done. Real app starts in Phase 1.</Paragraph>
      <Button size="$4" theme="red" onPress={signOut} marginTop="$6">
        Sign out
      </Button>
    </YStack>
  )
}
```

- [ ] **Step 6: Update root layout to redirect from `/`**

Replace `apps/mobile/app/_layout.tsx`:
```typescript
import { TamaguiProvider } from 'tamagui'
import { Slot } from 'expo-router'
import { useColorScheme } from 'react-native'
import config from '../tamagui.config'

export default function RootLayout() {
  const colorScheme = useColorScheme()
  return (
    <TamaguiProvider config={config} defaultTheme={colorScheme === 'dark' ? 'dark' : 'light'}>
      <Slot />
    </TamaguiProvider>
  )
}
```

Replace `apps/mobile/app/index.tsx` with a session-aware redirect (this replaces the placeholder from Task 2):
```typescript
import { Redirect } from 'expo-router'
import { useSession } from '@/hooks/useSession'
import { Spinner, YStack } from 'tamagui'

export default function Index() {
  const { session, loading } = useSession()
  if (loading) {
    return (
      <YStack flex={1} alignItems="center" justifyContent="center">
        <Spinner />
      </YStack>
    )
  }
  return session ? <Redirect href="/(app)" /> : <Redirect href="/(auth)/welcome" />
}
```

- [ ] **Step 7: Verify typecheck + run app**

Run: `pnpm typecheck` — PASS expected.
Run: `pnpm dev` and reload — should see Welcome screen.

(Note: actual Apple/Google sign-in won't work yet because OAuth credentials aren't configured. End-to-end manual test happens in Chunk 5 Task 23.)

- [ ] **Step 8: Commit**

```bash
git add apps/mobile/
git commit -m "feat(mobile): build Welcome + sign-in screens with auth group routing"
```

---

## Chunk 4 — Monitoring + RevenueCat install

### Task 16: Install and configure Sentry

**Files:**
- Create: `apps/mobile/src/monitoring/sentry.ts`
- Modify: `apps/mobile/app/_layout.tsx`

- [ ] **Step 1: Install Sentry**

Run from `apps/mobile`:
```bash
npx @sentry/wizard@latest -i reactNative
```

The wizard prompts for the Sentry project; select the one created in Prerequisites. It modifies `app.config.ts` and `package.json`.

**Important wizard caveat:** the wizard may rewrite `apps/mobile/app.config.ts` and drop our plugin entries (`expo-router`, `expo-apple-authentication`, `@react-native-google-signin/google-signin`). Open the file immediately after the wizard finishes and verify all our plugins are still present; re-add any the wizard removed.

- [ ] **Step 2: Implement Sentry init wrapper**

Create `apps/mobile/src/monitoring/sentry.ts`:
```typescript
import * as Sentry from '@sentry/react-native'
import { env } from '@/lib/env'

export function initSentry() {
  if (!env.SENTRY_DSN) {
    console.info('SENTRY_DSN not set, skipping Sentry init')
    return
  }
  Sentry.init({
    dsn: env.SENTRY_DSN,
    enableAutoSessionTracking: true,
    tracesSampleRate: 0.1,
  })
}

export { Sentry }
```

- [ ] **Step 3: Init in root layout**

Update `apps/mobile/app/_layout.tsx` to call `initSentry` at module load:
```typescript
import { TamaguiProvider } from 'tamagui'
import { Slot } from 'expo-router'
import { useColorScheme } from 'react-native'
import config from '../tamagui.config'
import { initSentry, Sentry } from '@/monitoring/sentry'

initSentry()

function RootLayout() {
  const colorScheme = useColorScheme()
  return (
    <TamaguiProvider config={config} defaultTheme={colorScheme === 'dark' ? 'dark' : 'light'}>
      <Slot />
    </TamaguiProvider>
  )
}

export default Sentry.wrap(RootLayout)
```

- [ ] **Step 4: Add a dev-only error capture button to verify Sentry**

In `apps/mobile/app/(app)/index.tsx`, add a dev-only "throw test error" button below the Sign Out button. Uses `captureException` (NOT `nativeCrash`) so the app stays usable for the rest of the smoke test.

```typescript
import { Sentry } from '@/monitoring/sentry'
// ... inside Home, below sign-out button:
{__DEV__ && (
  <Button
    size="$3"
    onPress={() => Sentry.captureException(new Error('LeanBuddy Phase 0 Sentry test'))}
    theme="orange"
    marginTop="$2"
  >
    Trigger test error (dev only)
  </Button>
)}
```


- [ ] **Step 5: Commit**

```bash
git add apps/mobile/ pnpm-lock.yaml
git commit -m "feat(mobile): wire Sentry with init helper and dev test trigger"
```

### Task 17: Install and configure PostHog

**Files:**
- Create: `apps/mobile/src/monitoring/posthog.ts`
- Modify: `apps/mobile/app/_layout.tsx`

- [ ] **Step 1: Install PostHog**

Run from `apps/mobile`: `pnpm add posthog-react-native`

- [ ] **Step 2: Implement PostHog wrapper**

Create `apps/mobile/src/monitoring/posthog.ts`:
```typescript
import { PostHog, PostHogProvider } from 'posthog-react-native'
import { env } from '@/lib/env'

let client: PostHog | null = null

export function initPostHog() {
  if (!env.POSTHOG_KEY) {
    console.info('POSTHOG_KEY not set, skipping PostHog init')
    return null
  }
  client = new PostHog(env.POSTHOG_KEY, {
    host: env.POSTHOG_HOST,
    captureAppLifecycleEvents: true,
  })
  return client
}

export { client as posthog, PostHogProvider }
```

- [ ] **Step 3: Wrap app in PostHogProvider**

Update `apps/mobile/app/_layout.tsx`:
```typescript
import { TamaguiProvider } from 'tamagui'
import { Slot } from 'expo-router'
import { useColorScheme } from 'react-native'
import config from '../tamagui.config'
import { initSentry, Sentry } from '@/monitoring/sentry'
import { initPostHog, PostHogProvider } from '@/monitoring/posthog'

initSentry()
const phClient = initPostHog()

function RootLayout() {
  const colorScheme = useColorScheme()
  const tree = (
    <TamaguiProvider config={config} defaultTheme={colorScheme === 'dark' ? 'dark' : 'light'}>
      <Slot />
    </TamaguiProvider>
  )
  if (!phClient) return tree
  return <PostHogProvider client={phClient}>{tree}</PostHogProvider>
}

export default Sentry.wrap(RootLayout)
```

- [ ] **Step 4: Capture sign-in event**

Update `apps/mobile/src/lib/auth/index.ts` to capture sign-in events:
```typescript
import { posthog } from '@/monitoring/posthog'
import { signInWithApple as appleImpl } from './apple'
import { signInWithGoogle as googleImpl } from './google'
import { supabase } from '../supabase'

export async function signInWithApple() {
  const res = await appleImpl()
  if (res.ok) posthog?.capture('sign_in_succeeded', { provider: 'apple' })
  return res
}

export async function signInWithGoogle() {
  const res = await googleImpl()
  if (res.ok) posthog?.capture('sign_in_succeeded', { provider: 'google' })
  return res
}

export async function signOut(): Promise<void> {
  await supabase.auth.signOut()
  posthog?.capture('sign_out')
}
```

- [ ] **Step 5: Commit**

```bash
git add apps/mobile/ pnpm-lock.yaml
git commit -m "feat(mobile): wire PostHog and capture auth events"
```

### Task 18: Install RevenueCat SDK (no products, no init yet)

**Files:**
- Modify: `apps/mobile/package.json`

We install the package now so Phase 4 can wire it without re-touching dependencies. No init runs in Phase 0.

- [ ] **Step 1: Install**

Run from `apps/mobile`: `pnpm add react-native-purchases`

- [ ] **Step 2: Add to docs**

Append to `apps/mobile/src/monitoring/posthog.ts` a comment block — actually just add a tracker file.

Create `apps/mobile/src/lib/revenuecat.ts`:
```typescript
// Phase 4 wires this. Installed in Phase 0 to avoid dependency churn later.
// Spec ref: docs/superpowers/specs/2026-04-20-leanbuddy-design.md §10.3
export const REVENUECAT_PHASE = 'installed-not-initialized'
```

- [ ] **Step 3: Commit**

```bash
git add apps/mobile/ pnpm-lock.yaml
git commit -m "chore(mobile): install RevenueCat SDK (init in Phase 4)"
```

---

## Chunk 5 — CI/CD + smoke test

### Task 19: GitHub Actions for lint + typecheck + test

**Files:**
- Create: `.github/workflows/ci.yml`

- [ ] **Step 1: Create CI workflow**

```yaml
name: CI

on:
  pull_request:
  push:
    branches: [main]

jobs:
  ci:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version-file: '.nvmrc'
          cache: 'pnpm'
      - uses: pnpm/action-setup@v4
        with:
          version: 9
      - name: Install
        run: pnpm install --frozen-lockfile
      - name: Lint
        run: pnpm lint
      - name: Typecheck
        run: pnpm typecheck
      - name: Test
        run: pnpm test
```

- [ ] **Step 2: Commit + push to verify**

```bash
git add .github/
git commit -m "ci: add lint + typecheck + test workflow"
git push origin <your-branch>
```

Open the PR. Verify the workflow runs green. If not, fix and re-commit.

### Task 20: EAS Build preview workflow

**Files:**
- Create: `apps/mobile/eas.json`
- Create: `.github/workflows/eas-preview.yml`

- [ ] **Step 1: Login to EAS locally**

Run from `apps/mobile`:
```bash
npx eas login
npx eas init  # creates the project, fills in app.config.ts extra.eas.projectId
```

- [ ] **Step 2: Create EAS profile config**

Create `apps/mobile/eas.json`:
```json
{
  "cli": {
    "version": ">= 13.0.0",
    "appVersionSource": "remote"
  },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal",
      "ios": { "simulator": true }
    },
    "preview": {
      "distribution": "internal",
      "ios": { "simulator": true },
      "android": { "buildType": "apk" }
    },
    "production": {
      "autoIncrement": true,
      "ios": { "resourceClass": "m-medium" }
    }
  },
  "submit": {
    "production": {}
  }
}
```

- [ ] **Step 3: GitHub Actions workflow**

Create `.github/workflows/eas-preview.yml`:
```yaml
name: EAS Preview Build

on:
  pull_request:
    paths:
      - 'apps/mobile/**'
      - 'packages/shared/**'
      - 'pnpm-lock.yaml'

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version-file: '.nvmrc'
          cache: 'pnpm'
      - uses: pnpm/action-setup@v4
        with:
          version: 9
      - name: Install
        run: pnpm install --frozen-lockfile
      - uses: expo/expo-github-action@v8
        with:
          eas-version: latest
          token: ${{ secrets.EXPO_TOKEN }}
      - name: Build preview
        working-directory: apps/mobile
        run: eas build --platform all --profile preview --non-interactive --no-wait
```

- [ ] **Step 4: Add EXPO_TOKEN secret to GitHub repo**

In GitHub repo Settings → Secrets and variables → Actions, add `EXPO_TOKEN` (generated via `npx eas whoami` then `npx eas build:configure` or directly at https://expo.dev/accounts/.../settings/access-tokens).

- [ ] **Step 5: Commit and verify**

```bash
git add .github/ apps/mobile/eas.json apps/mobile/app.config.ts
git commit -m "ci: add EAS preview build workflow"
git push
```

Verify the build kicks off in expo.dev for the PR.

### Task 21: Configure remote Supabase project + deploy schema

This is a one-time manual step plus a CI workflow.

**Files:**
- Create: `.github/workflows/supabase-deploy.yml`

- [ ] **Step 1: Link local to remote Supabase project**

Run: `supabase link --project-ref <YOUR_PROJECT_REF>`
The project ref is in your Supabase dashboard URL.

- [ ] **Step 2: Push migrations to remote**

Run: `supabase db push`
Expected: All 3 migrations apply to production. Verify in Supabase Studio (cloud).

- [ ] **Step 3: Configure auth providers in Supabase dashboard**

In the Supabase dashboard, Authentication → Providers:

**Apple — exact setup (this is where most teams get stuck):**
1. In Apple Developer Portal → Identifiers, create a Services ID with identifier `app.leanbuddy.signin` (separate from the App ID `app.leanbuddy.mobile`).
2. Enable "Sign In with Apple" on the Services ID. Configure with:
   - Domain: `<YOUR_PROJECT_REF>.supabase.co`
   - Return URL: `https://<YOUR_PROJECT_REF>.supabase.co/auth/v1/callback`
3. In Apple Developer Portal → Keys, create a new key with "Sign In with Apple" enabled, associated with the App ID. Download the `.p8` file (you can only download once).
4. In Supabase dashboard → Authentication → Providers → Apple, paste:
   - **Client IDs:** `app.leanbuddy.mobile` (the iOS app bundle ID) + `app.leanbuddy.signin` (the Services ID), comma-separated
   - **Secret Key (for OAuth):** generate a JWT from your `.p8` per Supabase's docs, paste here
   - Toggle on, save
5. Common gotcha: if Apple Sign-In returns "invalid_client" on first attempt, the Services ID's return URL is wrong, or the Services ID isn't included in the Client IDs list.

**Google — exact setup:**
1. In Google Cloud Console → APIs & Services → Credentials, create:
   - OAuth Web Client (used by Supabase's callback) — note Client ID + Secret
   - OAuth iOS Client (used by mobile app for native sign-in) — note Client ID + reverse-DNS URL scheme
   - OAuth Android Client (uses your app's SHA-1 fingerprint from `eas credentials`)
2. In Supabase dashboard → Auth → Providers → Google, paste Web Client ID + Web Client Secret. Toggle on, save.
3. Add Web Client ID to `.env` as `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`. iOS Client ID as `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`.
4. In `app.config.ts`, replace the placeholder `iosUrlScheme: 'com.googleusercontent.apps.PLACEHOLDER'` with the actual reverse-DNS form of your iOS Client ID (Google Cloud Console shows it).

**Redirect URL:** Add `leanbuddy://auth-callback` to Allowed Redirect URLs in Supabase Auth settings.

- [ ] **Step 4: GitHub Actions workflow for migrations**

Create `.github/workflows/supabase-deploy.yml`:
```yaml
name: Supabase Deploy

on:
  push:
    branches: [main]
    paths:
      - 'supabase/migrations/**'

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: supabase/setup-cli@v1
        with:
          version: latest
      - run: supabase link --project-ref ${{ secrets.SUPABASE_PROJECT_REF }} --password ${{ secrets.SUPABASE_DB_PASSWORD }}
      - run: supabase db push --linked --password ${{ secrets.SUPABASE_DB_PASSWORD }}
        env:
          SUPABASE_ACCESS_TOKEN: ${{ secrets.SUPABASE_ACCESS_TOKEN }}
```

Add the 3 secrets in GitHub: `SUPABASE_ACCESS_TOKEN` (from supabase.com/dashboard/account/tokens), `SUPABASE_PROJECT_REF`, `SUPABASE_DB_PASSWORD`.

- [ ] **Step 5: Commit**

```bash
git add .github/
git commit -m "ci: auto-deploy Supabase migrations on push to main"
```

### Task 22: Update mobile `.env` with remote Supabase

- [ ] **Step 1: Create local `.env`**

Copy `apps/mobile/.env.example` to `apps/mobile/.env` and fill in:
- `EXPO_PUBLIC_SUPABASE_URL` — from Supabase dashboard
- `EXPO_PUBLIC_SUPABASE_ANON_KEY` — from Supabase dashboard (anon public key)
- `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` and `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` — from Google Cloud Console
- `EXPO_PUBLIC_SENTRY_DSN` — from Sentry project settings
- `EXPO_PUBLIC_POSTHOG_KEY` — from PostHog project settings

The `.env` file is gitignored (already in our `.gitignore`).

- [ ] **Step 2: Document required env in README**

Append to `README.md`:
```markdown
## Environment

Copy `apps/mobile/.env.example` to `apps/mobile/.env` and fill in real values
from Supabase, Google Cloud, Sentry, and PostHog dashboards.

For CI, set the following GitHub repo secrets:
- `EXPO_TOKEN`
- `SUPABASE_ACCESS_TOKEN`
- `SUPABASE_PROJECT_REF`
- `SUPABASE_DB_PASSWORD`
```

- [ ] **Step 3: Commit (no env file)**

```bash
git add README.md
git commit -m "docs: document required env vars and GitHub secrets"
```

### Task 23: End-to-end smoke test (manual, the Phase 0 demo gate)

- [ ] **Step 1: Build a development client for both platforms**

Run from `apps/mobile`:
```bash
eas build --profile development --platform ios
eas build --profile development --platform android
```

Wait for builds. **Realistic times on EAS free tier:** iOS ~15-30 min, Android ~30-60 min (queue time varies). Plan to start builds and work on something else while they run. Install on real devices or simulators when ready.

- [ ] **Step 2: iOS Apple Sign-In test**

On iPhone (real device required for Apple Sign-In):
1. Launch app
2. See Welcome screen
3. Tap "Get started" → Sign in screen
4. Tap Apple Sign In button → Apple Auth modal → choose email-share preference → confirm
5. Expected: Lands on `(app)/index` showing "Welcome, {name}"
6. Tap "Sign out" → returns to Welcome

- [ ] **Step 3: iOS Google Sign-In test**

Same flow, tap "Continue with Google" instead. Expected: Google auth flow, lands on home.

- [ ] **Step 4: Android Google Sign-In test**

On Android device:
1. Launch app
2. Same flow with Google → lands on home

- [ ] **Step 5: Verify users row created**

In Supabase Studio (cloud) → Table editor → users:
Expected: 1+ rows, with correct `auth_provider`, `email_is_relay` flag (true for Apple Hide-My-Email cases), and `email` populated (or null for full hide).

Check `auth.users` for the same UUIDs.

- [ ] **Step 6: Verify RLS works (cross-user blocking)**

Sign in as User A. Note the UUID. Sign out, sign in as User B.
In Supabase Studio with User B's session, query: `SELECT * FROM public.users WHERE id = '<USER_A_UUID>';`
Expected: 0 rows (RLS blocks).

- [ ] **Step 7: Verify Sentry captures errors**

In dev build, tap the dev-only "Trigger test error" button. Wait ~30s.
In Sentry dashboard: 1 new event appears with the test crash.

- [ ] **Step 8: Verify PostHog captures sign-in event**

In PostHog dashboard → Events → see `sign_in_succeeded` events with `provider` property.

- [ ] **Step 9: Document any gotchas in PHASE_0_NOTES.md**

Create `docs/superpowers/notes/2026-04-20-phase-0-gotchas.md` capturing anything unexpected encountered during the build (e.g., "Apple Sign-In requires entitlement X", "Google iOS client ID needed reverse-DNS prefix in URL scheme"). This informs Phase 1 plan.

- [ ] **Step 10: Final Phase 0 commit**

```bash
git add docs/superpowers/notes/
git commit -m "docs: phase 0 gotchas and lessons"
```

---

## Phase 0 Definition of Done

All boxes checked = Phase 0 complete:

- [ ] Monorepo set up with pnpm workspaces; `pnpm install` works clean from a fresh clone
- [ ] `pnpm typecheck` passes across all packages
- [ ] `pnpm lint` passes across the monorepo
- [ ] `pnpm test` passes (env validation + useSession hook tests)
- [ ] `pnpm supabase:start` brings up local Supabase
- [ ] All 3 migrations apply cleanly via `supabase db reset`
- [ ] All 20 tables exist with correct column types and constraints
- [ ] RLS enabled on every table; cross-user reads blocked verified manually
- [ ] 3 pg_cron jobs registered (verified via `SELECT * FROM cron.job;`)
- [ ] Mobile app launches and renders Tamagui components
- [ ] Apple Sign-In works on iOS (real device); creates `users` row with correct `email_is_relay` value
- [ ] Google Sign-In works on iOS + Android; creates `users` row
- [ ] After sign-in, app shows "Welcome, {name}" home stub
- [ ] Sign-out returns user to Welcome screen
- [ ] Sentry captures a test crash from the dev-only button
- [ ] PostHog captures `sign_in_succeeded` and `sign_out` events
- [ ] CI workflow passes on PR (lint + typecheck + test)
- [ ] EAS preview build workflow runs on PR (build URL appears in expo.dev)
- [ ] Supabase migrations auto-deploy on push to main
- [ ] README documents env requirements + GitHub secrets

When all of these check, Phase 0 ships and we plan Phase 1.

---

## What Phase 0 deliberately does NOT include

To keep this chunk shippable in 2 weeks, the following are explicitly out of scope and land in Phase 1+:

- Onboarding flow (profile capture, calorie target calc) → **Phase 1**
- Manual food/exercise/weight logging UI → **Phase 1**
- History views and charts → **Phase 1**
- Local SQLite cache + sync layer → **Phase 1**
- Mascot UI, animations, quest system, streaks/XP → **Phase 2**
- Mascot persona JSON files (BUD/PEACH/ZEN/MOCHI/GREMS) → **Phase 2 deliverable**
- All Edge Functions and Gemini integration → **Phase 3**
- RevenueCat product configuration + paywalls → **Phase 4**
- Wisdom mode, ED safeguards, Health Connect integration → **Phase 5**
- Performance audit, animation polish, App Store assets → **Phase 6**

Each of those phases will get its own implementation plan, written when we begin that phase, and informed by what we learned in the previous phase.
