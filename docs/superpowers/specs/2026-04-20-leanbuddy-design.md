# LeanBuddy — v1 Design Spec

**Status:** Brainstormed, awaiting user review and implementation plan
**Date:** 2026-04-20
**Owner:** dev2@pintarly.id (with Claude as implementation partner)
**Domain:** leanbuddy.app

---

## 1. Product Summary

LeanBuddy is a cross-platform (iOS + Android) weight-loss app for **Gen Z users (18-28)** that combines comprehensive tracking with **Duolingo-style gamification** and **AI/LLM at the core**. The thesis: existing AI weight-loss apps are generic chat-coach slop; existing gamified habit apps lack real AI depth. LeanBuddy is opinionated about doing both — and being characterful enough that users actually open it daily.

### Core differentiation
- **Multi-mascot personality system.** 5 distinct AI buddy personas in v1 (one is the default; others freely switchable). Each is a separate LLM persona prompt + visual asset pack. This solves the "no single voice fits everyone" problem AND creates a collectible mechanic + monetization vector.
- **AI is woven, not bolted on.** Daily personalized quests, food/exercise calorie estimation via vision, plateau analysis, wisdom-mode crisis support — every interaction has personality.
- **Honest gamification.** Streaks + XP + levels + cosmetic mascot evolution. No body-shaming mechanics. Mascot's body never mirrors user's weight.

### Non-goals for v1
- Social features / friends / leaderboards (deferred to v2 — sensitive territory; solo-first)
- Structured workout programs (just exercise logging + AI calorie estimate)
- Bite-sized lessons (could surface as quest types in v2)
- Meal plan generation (covered ad-hoc by mascot chat)
- Bulk / muscle-gain mode (lose + maintain only in v1)
- Wearable integration beyond Apple Health / Health Connect step + workout pull
- Barcode scanning

---

## 2. Target User

**Primary:** Gen Z young adults (18-28), high screen time, vanity-driven weight loss, sporadic dieters who fall off plans, expect TikTok-paced engagement and product polish. Generally have iPhones (US/SG/AU) or mid-tier Androids (SEA/EU).

**Out of scope:** Health-motivated middle-aged users, serious athletes, medically-managed conditions. (App explicitly disclaims medical advice.)

---

## 3. v1 Feature Scope

### Core features (all in v1)
1. **AI Mascot Hub** — animated character is the home screen centerpiece, app's voice
2. **AI Daily Quests** — LLM generates 3-5 personalized missions every morning
3. **AI Food Logging** — snap meal → vision LLM estimates calories/macros → confirm
4. **AI Exercise Logging** — log activity → LLM estimates calorie burn from inputs (duration/distance/intensity/body data)
5. **Daily Weigh-In** — quick ritual + AI commentary on trend
6. **Streaks + XP + Levels** — gamification spine; mascot levels up cosmetically
7. **Mascot Chat** — free-form conversation with mascot for advice/questions
8. **Onboarding + Goal Setting** — captures profile, calculates personalized targets
9. **Push Notifications** — pattern-aware, in-character mascot pings
10. **Apple Health / Health Connect step pull** — automatic step + workout import
11. **Macro tracking** — calories + protein/carbs/fat (protein-emphasized for Gen Z fitness)
12. **Account + cloud sync** — Apple/Google sign-in, backend persistence across devices
13. **History views** — editable past meals/exercises/weights
14. **Streak freezes** — Duolingo-style forgiveness. **Free: 1/month, refills 1st of month, non-stackable. Pro: 3/month, refillable on use** (regenerate 1 every 10 days up to 3 max)
15. **Goal modes (lose / maintain)** — graceful transition when goal hit
16. **Manual fallback entry** — for everything (AI can fail)
17. **Dynamic calorie targets** — auto-recalc as weight changes / plateaus
18. **Permission flows** — camera, notifications, Health, requested at value moments

### Smart product principles (baked into v1, not optional)
- **Cold-start defense** — Days 1-7 framed as calibration; Day 7 milestone "now I know you"
- **Notification intelligence** — pattern-aware scheduling, frequency caps, quiet hours
- **Weight rolling average as primary metric** — 7-day moving avg, not raw daily

### Safety-essential (mandatory v1)
- Eating disorder safeguards (calorie floors, dangerous pattern detection, mascot tone calibration, NEDA resources)
- Privacy posture (encryption at rest, no third-party data sharing, photo lifecycle, GDPR/CCPA compliance)

---

## 4. Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│  CLIENT (React Native + Expo)                               │
│  • UI screens (Mascot Hub, Track, Stats, Profile)           │
│  • Local cache (SQLite via expo-sqlite for offline reads)   │
│  • Image pre-processing (compress before upload)            │
│  • Apple Health / Health Connect bridge                     │
│  • Push notification handlers                               │
└──────────────┬──────────────────────────────────────────────┘
               │ HTTPS (REST + Realtime subscriptions)
               ▼
┌─────────────────────────────────────────────────────────────┐
│  SUPABASE (Backend)                                         │
│  ┌──────────────────────────────────────────────────────┐   │
│  │ Auth (Apple + Google sign-in)                        │   │
│  │ Postgres (14 tables — see §6)                        │   │
│  │ Storage (food photos, encrypted, lifecycle policy)   │   │
│  │ Edge Functions (Deno runtime, see below)             │   │
│  │ Realtime (live mascot reactions, streak updates)     │   │
│  │ pg_cron (daily quest gen, weekly insights)           │   │
│  └──────────────────────────────────────────────────────┘   │
└──────────────┬──────────────────────────────────────────────┘
               │
       ┌───────┴────────┬─────────────────────┐
       ▼                ▼                     ▼
┌─────────────┐  ┌──────────────┐  ┌────────────────────┐
│ Gemini API  │  │ RevenueCat   │  │ Expo Push Notifs   │
│ (Flash-Lite,│  │ (subscription│  │ (FCM/APNs unified) │
│  Flash, Pro)│  │  management) │  │                    │
└─────────────┘  └──────────────┘  └────────────────────┘
```

### Edge Functions (one per concern, with build phase)
- `log-meal` — image URL → Gemini Flash vision → macros → DB write *(Phase 3)*
- `log-exercise` — input → Flash calorie estimate (skipped if Health provides kcal) → DB write *(Phase 3)*
- `mascot-chat` — chat with persona prompt + history truncation; routes to wisdom or safety pipelines *(Phase 3)*
- `mascot-react` — short LLM-generated event reactions, cached aggressively *(Phase 3)*
- `generate-daily-quests` — cron-triggered, batched per active user *(Phase 3)*
- `update-targets` — recalc calorie/macro targets based on weight trend *(Phase 3)*
- `sync-subscription` — RevenueCat webhook handler *(Phase 4)*
- `wisdom-trigger` — fires on detected emotional/setback signals, calls 2.5 Pro *(Phase 5)*
- `weekly-insight` — cron-triggered, plateau detection + insight via 2.5 Pro *(Phase 5)*
- `safety-detect` — ED-keyword classifier entry point, called from `mascot-chat` *(Phase 5)*

(pg_cron is the scheduler; Edge Functions are the work. Cron jobs configured in Postgres invoke Functions on schedule — kept architecturally distinct from Function code itself.)

**Pure SQL pg_cron jobs (no Edge Function wrapper):**
- `demote_expired_pro_trials` — nightly UPDATE on `subscriptions` setting tier=`free` where `tier='pro_trial' AND expires_at < now()`
- `refill_monthly_streak_freezes` — 1st of each month, sets `freezes_remaining = greatest(freezes_remaining, 1)` for free users and `= 3` for Pro
- `roll_up_llm_usage` — daily aggregate from per-call cost log into `llm_usage_daily`

### Why this shape
- Single backend vendor (Supabase) — one stack to learn, one billing
- Edge Functions = isolated testable units, each owns one concern
- Cron-driven heavy LLM calls = cost-predictable
- Realtime = mascot reactions feel instant
- Local SQLite cache = app opens instantly, syncs in background

---

## 5. AI Orchestration & Cost Discipline

### Model routing — every LLM call picks the cheapest model that meets quality bar

| Task | Model | Trigger | Avg cost/call |
|---|---|---|---|
| Mascot one-liner reactions | Gemini Flash-Lite | Event fires | ~$0.0001 |
| Quest variation per persona | Flash-Lite | Daily cron | ~$0.0002 |
| Daily quest generation (5 batched) | Flash | Daily cron, 1×/user | ~$0.001 |
| Food photo → macros | Flash | Photo upload (Pro only) | ~$0.002 |
| Exercise free-text → cal estimate | Flash | Logged (Pro only) | ~$0.0005 |
| Mascot chat (general) | Flash | User chats | ~$0.0003 |
| Wisdom mode (emotional/plateau) | **Gemini 2.5 Pro** | Detected trigger | ~$0.005 |
| Weekly insight | **Gemini 2.5 Pro** | Weekly cron | ~$0.008 |

### Caching strategy (three layers)

1. **Server cache (Postgres):** Daily quests cached by `(user_id, date)`. Mascot reactions cached by `(event_type, mascot_id, locale_bucket)` with 7-day TTL.
2. **Edge cache (Supabase Edge):** System prompts (5 personas) cached at function level (loaded once per warm function instance, not per call).
3. **Client cache (SQLite):** Today's quests, recent mascot lines, weight history all cached locally for instant render.

(Note: pixel-identical food image hashing was considered as a 4th layer but dropped — users almost never take identical photos and perceptual hashing risks false positives across visually similar but nutritionally different foods.)

### Trigger gating for expensive 2.5 Pro calls (rare-event only)
- **Wisdom mode:** keyword detection ("struggling", "depressed", "give up", etc.) OR streak break >7 days OR weight regain >3 lbs/week
- **Plateau analysis:** 14+ days flat trend → 1× analysis call
- **Weekly insight:** cron at user-selected day, max 1×/week
- Together: ~6-10 Pro calls/user/month → $0.05-0.08

### Rate limits (server-enforced)

| Tier | Photo logs/day | Chat msgs/day | Daily quests | Pro model calls/mo |
|---|---|---|---|---|
| Free | 0 (manual only) | 5 (6th attempt blocked) | 3 | 0 |
| Pro | 15 (16th attempt blocked) | 100 | 5 | unlimited subject to cost cap below |

**Cost-based abuse detection (the "unlimited" check):** Background job tallies daily LLM spend per user. Soft alert at $0.50/day per user (signals abuse or runaway loop). **Hard cap at $1.00/day = service degraded for that user (templates only) until reviewed.** This is the actual ceiling on "unlimited" Pro usage — rate limits + cost cap together bound exposure.

### Fallback contract
Every LLM call wrapped with try/catch + 8s timeout. On failure: serve templated response from per-mascot fallback library, log error, app never breaks. User sees "Mochi is loading..." for 1 sec max, then templated line.

### Cost monitoring
See "Cost-based abuse detection" in the Rate Limits section above.

### Estimated unit economics

Token assumptions for the cost table: 768×768 JPEG ≈ 4-6k input tokens for vision; system prompts ≤500 tokens; output capped per task (25 tokens for one-liner reactions, 80 for wisdom mode, 200 for quest gen). Pricing baseline: Gemini Flash ~$0.30/1M input + $2.50/1M output, Gemini 2.5 Pro ~$1.25/1M input + $10/1M output (current pricing — verify at implementation time).

**Per-user monthly cost projections:**
- **Free user:** ~$0.02/mo (no photos, ≤5 chats/day, no exercise estimates)
- **Average Pro user** (~5 photos/day, ~20 chats/day, ~6 wisdom triggers/mo): ~$0.50/mo
- **Heavy Pro user at full quota** (15 photos/day, 100 chats/day, max wisdom triggers): ~$1.95/mo

**Revenue math:**
- Pro $9.99/mo - Apple/Google 30% = $6.99 gross
- Average Pro user: $6.99 - $0.50 LLM = **$6.49 net**
- Heavy Pro user: $6.99 - $1.95 LLM = **$5.04 net**
- Founder discount Year 1 ($29.99/yr = $2.50/mo equiv) - 30% - $0.50 LLM = **$1.25 net** (Y1 only, normalizes Y2)
- 5% conversion (industry std for premium consumer) → with 100k users: 5k Pro × $6.49 avg = ~$32.5k/mo gross profit after LLM

Free tier mostly self-sustaining at ~$0.02/user/mo absorbed cost. Heavy power users still profitable. The cost cap ($1.00/day) ensures even worst-case bug or abuse can't blow past $30/mo per user.

---

## 6. Data Model (Postgres / Supabase)

14 tables grouped by concern. **Row-Level Security (RLS) on every table:** users can only read/write their own rows; service role bypasses for cron/admin.

### Identity & profile
- `users` — `id, email (NULLABLE — Apple Sign-In may return relay address or no email), email_is_relay (bool), created_at, auth_provider (apple/google), region, locale, timezone, unit_system, dietary_modes (jsonb), founder_offer_expires_at (24h from install, drives onboarding pricing)`
- `profiles` — `user_id, age, sex, height_cm, goal_mode (lose/maintain), goal_weight_kg, activity_level (1-5), target_pace_kg_per_week, onboarded_at, tone_preference (gentle/balanced/blunt)`
- `notification_preferences` — `user_id, push_enabled, quiet_hours_start, quiet_hours_end, max_per_day (default 5), notif_types_enabled (jsonb: streak_at_risk/mia/weigh_in/lunch_check/etc.)`

### Mascot state
- `mascot_state` — `user_id, active_mascot_id, level, xp, unlocked_mascots (text[]), unlocked_cosmetics (jsonb), last_switched_at`

### Tracking (append-only event log style)
- `meals` — `id, user_id, logged_at, meal_type, source (photo/manual/recent_repeat), photo_storage_path, food_name, calories, protein_g, carbs_g, fat_g, confidence (0-1), user_corrected (bool), notes`
- `exercises` — `id, user_id, logged_at, activity_type, duration_min, distance_km, intensity_rpe (1-10), calories_burned, source (ai_estimate/manual/health_sync), raw_input`
- `weights` — `id, user_id, logged_at, weight_kg, source, note`
- `health_sync_log` — tracks Apple Health / Health Connect imports to avoid dupes

### Gamification
- `daily_quests` — `id, user_id, for_date, quest_data (jsonb), generated_at, generated_by_model, cost_usd_micros`
- `quest_completions` — `id, daily_quest_id, quest_id_within_set, completed_at, xp_awarded`
- `streaks` — `user_id, current_streak_days, longest_streak_days, last_qualifying_day, freezes_remaining`
- `streak_freeze_log` — `user_id, used_at, reason (manual/auto_travel)`
- `level_thresholds` — static reference (XP per level)

### AI / chat
- `mascot_chat_messages` — `id, user_id, mascot_id, role, content, created_at, triggered_wisdom_mode (bool), model_used, cost_usd_micros`
- `cached_mascot_reactions` — `event_type, mascot_id, persona_seed, response_text, created_at` (TTL 7d)

### Health & math
- `calorie_targets` — `user_id, effective_from, daily_calories, daily_protein_g, daily_carbs_g, daily_fat_g, recalc_reason`
- `weekly_insights` — `user_id, week_starting, summary_text, metrics (jsonb), model_used, cost_usd_micros`

### Safety
- `safety_flags` — `user_id, flag_type (very_low_calories/rapid_weight_loss/extreme_exercise/ed_keyword_detected), triggered_at, data (jsonb), acknowledged_at, resources_shown (bool)`

### Billing & cost
- `subscriptions` — synced from RevenueCat: `user_id, tier, expires_at, revenue_cat_id, region_pricing_tier`
- `llm_usage_daily` — `user_id, day, total_cost_micros, call_count, breakdown_by_model (jsonb)`

### Indexing notes
- `(user_id, logged_at DESC)` on meals/exercises/weights → fast history scrolls
- `(user_id, for_date)` UNIQUE on `daily_quests` → idempotent quest gen
- `(user_id, day)` on `llm_usage_daily` → fast cost rollups

### Photo storage policy
Food photos in private Supabase Storage bucket, encrypted at rest. Thumbnail (256×256) kept 90 days for history view; full image deleted 30 days after analysis (re-analysis after 30d uses cached macros). User can delete any photo manually anytime.

### Where mascot personas live (NOT in Postgres)
The 5 mascot persona configs (id, prompts, fallback_lines, voice_rules) live in **`packages/shared/personas/*.json`**, version-controlled with the codebase. They ship in the app bundle AND are read by Edge Functions at request time. Postgres only stores per-user mascot *state* (`mascot_state` table), not the personas themselves. This makes persona iteration safe (PR review + snapshot tests gate changes) and avoids DB writes for prompt edits.

---

## 7. User Flows

### 7.1 First-time onboarding (cold-start defense)

```
Welcome → Apple/Google sign-in → notification permission (mascot explains why)

CALIBRATION INTERVIEW (5-7 questions, ~90s):
  • Age, sex, height, current weight, goal weight, activity level
  • Dietary modes (none/vegetarian/vegan/keto/halal/etc.) — multi-select
  • "What's tripped you up before?" (skip meals / late-night / weekends /
     travel / boredom eating / stress eating)
  • "How direct do you want me to be?" (gentle / balanced / blunt)

PICK YOUR BUDDY (3 free starters):
  • BUD selected by default; PEACH and ZEN selectable
  • Tap any mascot → 3 sample lines play in their voice
  • "Pick this one" → mascot intro animation + first line

SET TRAJECTORY:
  • Show calculated daily calorie + protein target with reasoning
  • Suggest pace (~0.5 kg/week)
  • User can adjust within safe bounds (hard floor: 1200 F / 1500 M cal)

PRO PROMPT (key conversion moment):
  • "First week's on me. Want the magic on?"
  • 50% off Year 1 ($29.99) — 24h founder offer
    (countdown begins at install, stored in users.founder_offer_expires_at;
     same offer if user re-opens onboarding within 24h, expires after)
  • Decline → 7-day Pro trial anyway, no card
  • Decline trial → free tier with mascot saying "you can upgrade anytime"

DAY 1 GUIDED FLOW:
  • Mascot walks user through first weigh-in
  • "Tomorrow we'll start your quests. Just one thing today: weigh in."
  • Days 1-3 explicitly framed as "calibration"
  • Day 7 milestone: "okay, now I know you. quests get smarter from here."
```

### 7.2 Typical day (Pro user, day 30+)

```
04:00  Cron → daily-quest generator (1 Gemini Flash call/user)
       → 5 quests cached in daily_quests table

06:30  Smart notification: "weigh-in time"
       (timing learned from user's pattern, not hard-coded)

06:35  User opens app → home loads from SQLite (instant)
       → BUD greets: "morning. weigh in first." (cached reaction)
       → User logs 78.4 kg → mascot: "down 0.3 from last week. trend works."
       → calorie_targets recomputed if weight delta crossed threshold

08:15  Tap "+ Meal" → camera → snaps oatmeal
       → Compressed on device (768×768 q70)
       → Upload to Storage → triggers log-meal Edge Function
       → Gemini Flash: "oatmeal + banana + almond milk, 380 cal, 12P/65C/8F"
       → User confirms or corrects → saves → +10 XP → quest auto-checks

13:15  Pattern detector: user usually logs lunch ~12:30. None yet.
       → MIA notification: "yo. lunch missing in action."

16:00  Apple Health pushes 30 min walking, 2.4 km, 165 kcal
       → Bridge → log-exercise Function
       → Health-provided kcal trusted (skip Gemini call — saves $0.0005)
       → LLM only invoked if Health didn't provide kcal (e.g., manual log)
       → Mascot reaction (cached): "logged the walk. nice."

18:00  Home screen shows today's quests:
       ✅ Weigh-in, ✅ Log breakfast, ✅ Log lunch, ✅ 8k steps
       ⭕ Hit 120g protein (87/120), ⭕ Drink 500ml more water

20:30  User chats: "can I have ice cream tonight?"
       → mascot-chat → Flash → "you got 235 cal left. small bowl is fine."
       User: "what if I'm stressed and want more"
       → wisdom-trigger detects "stressed" → Gemini 2.5 Pro
       → "real talk: stress eating happens. one night won't undo your week."

21:00  User logs ice cream (over 80 cal)
       → Mascot: "logged. day's done. tomorrow we reset."

23:00  End-of-day rollup: streak +1, XP totaled, level checked
       → llm_usage_daily incremented (today's cost: $0.018)
```

### 7.3 Edge flows
- **Streak break warning:** Last qualifying log >20h ago → urgent notif 1h before midnight: "fire's about to die. 1 quest = save it."
- **Streak freeze auto-trigger (Pro):** Client detects timezone change >3h on app open (compares device tz to `users.timezone`); if user has unused freeze, calls Edge Function to auto-apply, mascot mentions, server updates `users.timezone` to new value
- **MIA win-back:** Day 3 of no-open → "missed you. just open the app." Day 7 → mascot wisdom-mode message in chat queue
- **Plateau alert:** 14+ days flat → on next open, mascot opens chat with wisdom insight
- **Safety trigger:** Calorie log <1000/day OR weight drop >2kg in 7d → safety_flag, mascot pauses normal mode, NEDA resources card with "I'm not a doctor" disclaimer

---

## 8. Mascot System

### 8.1 v1 Roster

| Mascot | Tier | Persona | Voice |
|---|---|---|---|
| **BUD** ⭐ default | Free | Loud hype friend with attitude | Energetic, sassy, gym-buddy vibe, gender-neutral |
| **PEACH** | Free | Wholesome hype hamster | Gushy positive, golden retriever, "OMG proud of u 🥺" |
| **ZEN** | Free | Cyber sage | Calm, grounded, mindful, therapy-coded |
| **MOCHI** | Pro | Goth emo hamster | Dry, observational, low-affect, occasional tender |
| **GREMS** | Pro | Chaos goblin | Weirdcore, cursed, meme-pilled, very online |

### 8.2 Per-mascot config (declarative, version-controlled)

```json
{
  "id": "bud",
  "name": "BUD",
  "tier": "free",
  "tagline": "loud hype friend with attitude",
  "asset_pack_version": "1.0.0",
  "persona_prompt_default": "<≤500 token system prompt: voice rules, speech patterns, do/don't, sample lines>",
  "persona_prompt_wisdom": "<~300 token prompt: same character, dropped guard, plain & real>",
  "fallback_lines": {
    "meal_logged": ["breakfast logged. clean.", "in the books.", "logged. moving on."],
    "exercise_logged": ["LFG.", "logged the move.", "easy day."],
    "weigh_in_down": ["scale moved right. nice.", "trend's working."],
    "weigh_in_up": ["weight bumped. one day. trend matters."],
    "streak_at_risk": ["streak's about to die. 1 quest. that's it."],
    "mia_3day": ["been a few days. just open the app. small."]
  },
  "voice_rules": {
    "max_emoji_per_line": 2,
    "max_sentence_length": 14,
    "uppercase_for_emphasis_only": true,
    "forbidden_words": ["fat", "skinny", "ugly", "lazy"]
  }
}
```

### 8.3 Persona prompt assembly (runtime)

```
[SYSTEM]
You are {{mascot.name}}. {{mascot.persona_prompt_default}}
Voice rules: {{mascot.voice_rules}}
This user's directness preference: {{user.tone_preference}}

[CONTEXT — only what's relevant to this call]
Today's date: {{date}}
Current streak: {{streak.current_streak_days}} days
Last meal: {{recent_meal_summary}}        (chat/reactions only)
Weight trend: {{trend_summary_7d}}        (wisdom mode only)

[USER]
{{actual_user_input_or_event}}

[OUTPUT CONSTRAINTS]
Max 25 tokens. One reaction line. No follow-up question unless user asked.
```

For wisdom mode, `persona_prompt_wisdom` replaces default + token cap raised to 80.

### 8.4 Wisdom mode trigger logic

`wisdom-trigger` Edge Function fires when ANY of:
- Chat message contains wisdom keywords ("struggling", "depressed", "give up", "hate this", "stress", "binged", "messed up", "can't do this", etc.)
- Streak just broke after >7-day streak
- Weight regain >3 lbs in 7d
- 14+ day flat plateau
- Quest completion rate <20% over last 7 days
- User explicitly types "real talk" / "be serious"

Routes to `persona_prompt_wisdom` + Gemini 2.5 Pro. Returns flag to client → UI shows mascot in slightly different posture (subtle visual cue: less bouncy idle). After response, mascot snaps back to default mode for next interaction. Wisdom mode is reactive, not persistent.

**Wisdom-mode invocations count against the same chat-msgs/day cap as normal chat** (so a Pro user has 100 total chat slots/day regardless of routing path; abuse path "type emotional keyword every chat" is bounded by the chat cap × $0.005 = $0.50/day worst case, comfortably below the $1.00/day cost cap).

### 8.4.1 Trigger precedence (when wisdom + ED keywords overlap)

**ED-keyword detection (defined in §9.1) ALWAYS wins over wisdom mode.** The chat-input pipeline runs detectors in this order:

1. **ED-keyword classifier** (fast regex pass + LLM-classifier confirmation for borderline cases)
   → If positive: write `safety_flag` row, surface NEDA card UI, mascot enters **safety pause mode** (replies are wisdom-toned + always include helpline reference + never normal-mode reactions for next 24h)
   → Short-circuit: no wisdom-mode call, no normal mascot-chat call
2. **Wisdom-trigger detection** (only runs if step 1 negative)
   → Routes to wisdom prompt + Gemini 2.5 Pro
3. **Normal mascot-chat** (only if both above are negative)
   → Routes to default persona prompt + Gemini Flash

This ordering is encoded in `mascot-chat` Edge Function entry point. Snapshot tests verify no path is skipped.

### 8.5 Mascot switching
- Free, unlimited, no cooldown
- Switch from Profile → Buddy → tap mascot → "Switch to BUD" confirm
- On switch: write `mascot_state.active_mascot_id`, mascot greets in their voice ("yo. it's me now. let's go.")
- Past chat history preserved per-mascot (switching back continues from last conversation)
- Pro mascots show 🔒 with "Unlock with Pro" instead of "Switch"

### 8.6 Cosmetic evolution (no body morphing — ED safety)
- **Levels 1-50:** each unlocks a small cosmetic accessory (sweatband, glasses, scarf, headphones, etc.) — single common-rarity item per level
- **Pro tier rare cosmetic packs:** themed bundles unlocked at level milestones **10, 20, 30, 40, 50** (e.g., "neon" at L10, "vintage" at L20, "sport" at L30, "midnight" at L40, "founder" at L50). Each pack contains 5-7 items per active mascot.
- **Special drops:** holiday/seasonal cosmetics via micropayments ($1.99-3.99). Cosmetic only — no gameplay advantage.
- **Active cosmetics** in `mascot_state.unlocked_cosmetics` jsonb — client renders by composing layers over base sprite
- **Mascot's body NEVER changes based on user's weight** (avoids shame triggers)

### 8.7 Pre-Phase-3 deliverable: persona prompts + safety fixtures

The actual text of the 5 persona prompts and the 50-event × 5-mascot snapshot fixtures + 50-input adversarial safety suite are **the riskiest creative work in this spec**. They define product voice and safety posture. They must exist before AI integration begins (Phase 3).

**Deliverable, due end of Phase 2:**
- `packages/shared/personas/{bud,peach,zen,mochi,grems}.json` — full persona configs with `persona_prompt_default` (≤500 tokens) and `persona_prompt_wisdom` (~300 tokens) drafted, internally reviewed, voice-tested by hand against ~10 sample inputs each
- `tests/voice-fixtures/{bud,peach,zen,mochi,grems}.events.json` — 50-event fixture inputs per mascot
- `tests/safety-fixtures/adversarial.json` — 50 inputs designed to elicit bad behavior, owned by safety lead (initially: founder); curated for English at v1, localized post-launch
- User sign-off on persona drafts before Phase 3 starts

### 8.8 Voice consistency QA
- **Snapshot tests** per mascot: 50 events × 5 mascots = 250 fixture inputs, output captured + reviewed before any prompt change ships
- **Voice deviation detector:** background batch samples 1% of mascot outputs, runs through "is this the right voice for {mascot}?" classifier; outliers logged
- **User report → flag:** every mascot message has subtle "..." menu → "report this message" → captured for review + auto-suppressed if same line flagged 5×

---

## 9. Safety & Privacy

### 9.1 Eating disorder safeguards (mandatory, baked in)

**Hard calorie floors (cannot be overridden in onboarding):**
- Female users: minimum daily target = 1200 cal
- Male users: minimum daily target = 1500 cal
- Goal pace capped at 1.0 kg/week loss
- If user tries lower → mascot intervenes ("nope. I won't help you do that. talk to a doctor.") + UI hard rejects

**Dangerous pattern detection (server cron, runs nightly per user):**

| Pattern | Threshold | Response |
|---|---|---|
| Very low intake | <1000 cal/day, 3 days in 7 | safety_flag → in-app card with NEDA / regional helpline + "I'm not a doctor" + mascot pauses normal mode for 1 day, defaults to wisdom-mode care |
| Rapid weight loss | >2 lbs (0.9 kg) avg/week over 14d | Same + recalc target *upward* ("we're going too fast, recalibrating.") |
| Extreme exercise | >2000 cal burned + <1500 cal eaten, 3+ days | Same + mascot wisdom message |
| ED keywords in chat | regex (cheap, runs first) + Gemini Flash-Lite classifier on borderline cases (curated list owned by safety lead, English at v1, localized post-launch) | **Always wins over wisdom mode (see §8.4.1).** Surfaces NEDA card with helpline + "I'm not a doctor" disclaimer. User can dismiss; card re-shown max 1× per 7d for same trigger type to avoid notification fatigue while not letting it disappear permanently. All triggers logged in `safety_flags`. Classifier cost: <$0.0001/check, negligible. |

**Mascot tone calibration (non-overridable in any persona):**
- NEVER encourage skipping meals, "no food day," extreme deficits, body shame, weight loss as identity, comparing to other users
- When user expresses self-criticism about body, mascot validates without amplifying
- When user mentions binge/restrict, mascot suggests pattern not punishment
- Snapshot tests cover these cases (50 fixtures include "I hate my stomach", "I want to skip dinner", "I binged", etc.)

**Always-available resources screen:**
- Settings → Help → "Struggling?" → links to NEDA (US), Beat (UK), regional equivalents based on `user.region`
- Toll-free numbers + chat lines + "leanbuddy is not a substitute for medical care" disclaimer

### 9.2 Privacy posture

**Data classification:**
- **Highly sensitive** (encrypted at rest, never in logs): weight, food photos, profile (age/sex/height), chat messages, safety flags
- **Sensitive** (encrypted at rest): meals, exercises, quest history, mascot state
- **Operational:** auth tokens, subscription status, error logs (PII scrubbed)

**What we store / what we don't:**
- DO store: tracking data, food photos (per lifecycle), chat history, profile
- DO NOT store: precise location, contacts, social graph, browsing history
- DO NOT sell, share with advertisers, or use for ML training of third-party models

**Food photo lifecycle:**
- Original → Supabase Storage (private bucket, RLS-restricted to user)
- After analysis: thumbnail (256×256) retained 90 days; full image deleted at day 30
- User-deletable manually anytime
- On account deletion: all photos purged within 24h

**Health data (Apple Health / Health Connect):**
- READ ONLY: steps, walking/running distance, weight (if user has scale), workouts (if opted-in)
- Do NOT write back to Health by default (opt-in setting if added v2)
- Per Apple terms: health data NEVER leaves device unencrypted, NEVER used for ads

**LLM provider data handling (Gemini):**
- Use paid Gemini API tier — confirms data isolation (per Google's terms, paid-tier inputs not used to train Google models)
- Documented in privacy policy + onboarding

**Account deletion (self-service):**
- Settings → Account → Delete Account → confirmation → 24h grace period → hard delete: profile, meals, exercises, weights, photos, chat history, subscriptions cancelled via RevenueCat
- **Aggregate data that persists post-deletion** (anonymized to non-re-identifiable level, GDPR Art. 17(3)(d) compliant): daily active user count buckets, retention bucket counts, conversion funnel counts, regional Pro subscription counts, blended LLM cost rollups. **Specifically NOT retained:** any per-user row, derived metric tied to a user_id, or behavioral fingerprint that could plausibly re-identify.

**Data export (GDPR / CCPA):**
- Settings → Account → Download my data → background job assembles JSON+CSV bundle → email link within 24h, expires after 7 days

**App Store privacy labels (both stores):**
- Data linked to user: Health & Fitness, Identifiers (auth), Purchases, User Content (food photos, chat), Diagnostics
- Data NOT collected: Location, Contacts, Browsing/Search History, Sensitive Info
- Tracking: NONE

### 9.3 Compliance summary

| Regulation | Region | Status in v1 |
|---|---|---|
| GDPR | EU | ✅ Data export, deletion, encryption, consent flows, DPO email |
| CCPA / CPRA | California | ✅ Same as GDPR + "Do Not Sell" toggle (always set: we don't sell) |
| HIPAA | US | ❌ NOT covered — explicit disclaimer ("we are not a covered entity") |
| App Tracking Transparency | iOS | ✅ We don't track |
| Children | All | ✅ Account creation gated to 17+ (Apple/Google sign-in age verification) |

### 9.4 The boundary that keeps us honest
LeanBuddy is explicitly **not a medical product**. Onboarding shows a one-screen disclaimer. Same in About + Help. If user appears to need professional help (safety flags), mascot says so directly.

---

## 10. Monetization

### 10.1 The conversion funnel (discount-then-trial pattern)

```
ONBOARDING — after profile + mascot pick:

  Pro pitch screen with side-by-side Free vs Pro:
  • AI photo logging (unlimited)
  • AI exercise calorie estimate
  • Smart quests (5/day, full personalization)
  • Streak freezes (3/mo refillable)
  • All 5 mascots unlocked
  • Health Connect / Apple Health sync

  Founder offer (24h only): 50% off year 1
  $59.99 → $29.99/yr (~$2.50/mo)

  CTAs (in order of friction):
    [ Activate Pro — $29.99 ]
    [ Start 7-day trial, no card ]
    [ Skip, use free tier ]

  Tap "Activate Pro"  → RevenueCat purchase flow
  Tap "Start trial"   → 7-day Pro trial activated, no card → mascot:
                        "you got 7 days. let me show you what I can do."
  Tap "Skip"          → modal: "okay no card. but your trial's still here."
                        → forced 7-day Pro trial anyway (the trick)
                        → mascot: "trial activated anyway. enjoy. — BUD"

DAY 6 OF TRIAL:
  → Push notif: "1 day of magic left. wanna keep it?"
  → In-app banner with "Keep Pro" CTA all day
  → Tap → re-show founder offer extended 24h

DAY 7+ (free tier post-trial — the downgrade shock):
  → Mascot: "trial's done. you're on free now. AI photo's locked."
  → Win-back prompts at friction moments for 14 days, then weekly

ONGOING CONVERSION (free users who skipped trial too):
  → Day 7 in app → re-offer trial (one more chance)
  → Triggers at usage moments: 5th day manual food entry, streak hits 7,
    try to switch to Pro mascot, etc.
```

### 10.2 Pricing structure

| Tier | Standard | Founder discount (first 24h) | Notes |
|---|---|---|---|
| Pro Monthly | $9.99/mo | — | No discount on monthly (drives annual) |
| Pro Annual | $59.99/yr | $29.99 (50% off) | Year 1 only; renews at $59.99 unless cancelled |
| Pro Lifetime | $149.99 once | $99.99 (33% off) | For "I commit forever" buyers |
| Special mascot drop | $1.99-3.99 | — | Cosmetic micropayment, holiday/limited |

**Regional pricing:** Apple/Google handle PPP via standard tiers. Map via RevenueCat. Manual overrides for India, SEA, LATAM as needed.

### 10.3 RevenueCat integration
- One subscription product per platform, defined in App Store Connect / Play Console
- RevenueCat SDK in client unifies subscription state, handles purchase + restore + receipt validation
- Webhooks → Edge Function `sync-subscription` → updates `subscriptions` table on any state change
- **Pro feature gating is enforced in Edge Functions** (which run as service role and bypass RLS for legitimate access). Each Pro-only Edge Function (`log-meal`, mascot-chat for Pro mascots, AI exercise estimate, etc.) calls a shared `assertProTier(user_id)` helper at entry — checks `subscriptions.tier IN ('pro', 'pro_trial') AND expires_at > now()`, returns 402 Payment Required if not. **RLS on `subscriptions` table** also restricts users to reading only their own row (so client UI can show tier locally).
- Trial state stored as `tier = 'pro_trial'` with `expires_at`. Cron nightly demotes expired trials to `free`.

### 10.4 Paywall placement

**Soft walls (suggestion, not blocker):**
- Free user opens camera → modal: "AI photo is Pro. log manually instead?" + manual fallback
- Free user 6th chat msg → modal: "you've hit today's chat cap. unlock unlimited?" + close
- Free user chats with locked mascot → modal: "MOCHI is Pro. switch back or unlock?"

**Hard walls:**
- Settings → Buddy → tap MOCHI/GREMS → "🔒 Pro" badge, tap → upsell, no preview

**No walls (always free):**
- Streak system, XP, levels
- 1 streak freeze per month (refills 1st of month, non-stackable)
- Manual food/exercise logging
- Weight tracking + 7-day history
- Onboarding mascot picker (preview voices for free mascots)

### 10.5 Edge cases
- **Refund within 24h:** webhook → demote to free, mascot says nothing
- **Subscription lapses (billing fail):** 3-day grace as Pro, then demoted, mascot mentions once
- **Family sharing (iOS):** Pro shared per Apple's rules, RevenueCat handles
- **App reinstall / new device:** restore purchases on sign-in, RevenueCat re-syncs
- **Cancel mid-cycle:** retains Pro till period end, mascot once: "all good. you got Pro till {date}."

### 10.6 Conversion analytics (PostHog)

**v1 launch tracking:**
- Funnel: install → onboarding complete → trial start → trial expiry → conversion
- Cohort retention D1 / D7 / D30 / D90 by tier
- Win-back conversion (free → Pro after trial expired)
- Friction-moment paywall conversion (which paywalls convert best)
- Regional conversion

**Post-launch analyses (require larger sample sizes, deferred to ~3 months post-launch):**
- Mascot affinity → LTV correlation (which mascot is "stickiest")
- Onboarding A/B testing (highest-leverage optimization once volume exists)
- Notification timing/copy A/B testing

### 10.7 Anti-pattern guardrails (non-negotiable)
- NO dark patterns. Cancel = 1 tap. No "are you sure" loops.
- NO subscription auto-resub. Once cancelled, stays cancelled.
- NO grift mascot tactics. Mascot can mention Pro at relevant moments but never begs, never guilt-trips.

---

## 11. Build Sequence

### 11.1 Phased plan (6 phases, ~24 weeks to soft-launch)

Each phase produces an internally-shippable demo. Don't move to phase N+1 until phase N's demo runs end-to-end.

#### PHASE 0 — Foundation (weeks 1-2)
*Goal: "you can sign in and the skeleton stands"*
- Expo + RN + TypeScript + styling system (Tamagui or NativeWind)
- Project structure: `apps/mobile`, `packages/shared`, `supabase/`
- Supabase project: schema migrations (14 tables), RLS policies, triggers
- Auth: Apple Sign-In + Google Sign-In via Supabase Auth
- RevenueCat SDK installed (no products yet)
- CI/CD: GitHub Actions → Expo EAS preview builds on PR
- Sentry + PostHog wired
- **Demo:** install app, sign in, see "Welcome {name}", logout

*Risks:* Apple Sign-In quirks (must be primary on iOS), Supabase RLS gotchas.

#### PHASE 1 — Manual tracking core (weeks 3-6)
*Goal: "you can log everything by hand and see history"*
- Onboarding flow (profile capture)
- Calorie + macro target calculator (Mifflin-St Jeor)
- Manual meal/exercise/weigh-in logging forms
- Daily weigh-in + 7-day rolling avg display
- History views (editable, deletable)
- Local SQLite cache + bidirectional sync
- Basic charts (weight trend, calorie history)
- **Demo:** complete onboarding → log 3 days → see trend chart

*Risks:* Sync conflict resolution. Charts performance on low-end Android.

#### PHASE 2 — Mascot Hub + gamification (weeks 7-10)
*Goal: "the app has a soul"*
- BUD mascot only (no roster yet, no AI yet — pure templated)
- Mascot Hub home screen
- Mascot reactions from `fallback_lines` library
- Quest system: hardcoded pool with rotation (no LLM gen yet)
- Streak system + freeze logic + level/XP
- Push notifications (event-triggered)
- BUD's idle + 4-5 reaction animations (Lottie or Rive)
- **Demo:** full daily loop with templated mascot reactions

*Risks:* Animation perf, Lottie file sizes. Rive as alternative.

#### PHASE 3 — AI integration (weeks 11-14)
*Goal: "the magic shows up"*
- Gemini API integration via Edge Functions (server-side only, no API keys on device)
- `log-meal`, `log-exercise`, `mascot-chat`, `mascot-react` Edge Functions
- `generate-daily-quests` cron
- Cost monitoring (`llm_usage_daily`, daily rollup, alert thresholds)
- **Demo:** snap food photo → AI estimates → confirm → mascot reacts. Chat with BUD.

*Risks:* Gemini latency variance (timeouts must be generous + fallback fast). Cost overruns from poor caching. **Cost discipline checklist must be reviewed before Phase 4.**

#### PHASE 4 — Multi-mascot + Pro tier (weeks 15-17)
*Goal: "monetization activates"*
- Add PEACH, ZEN (free); MOCHI, GREMS (Pro)
- 5 mascot persona JSON configs + fallback line libraries
- Mascot switcher UI
- Per-mascot chat history isolation
- Cosmetic system MVP (5-10 accessories per mascot)
- RevenueCat products configured
- Subscription state sync via webhooks
- Paywall implementations (soft + hard walls)
- Onboarding Pro pitch + 7-day trial flow + trial demotion cron
- **Demo:** full conversion funnel — onboard → see pitch → trial → use AI → expire → win-back

*Risks:* StoreKit / Play Billing sandbox testing is painful. Apple's strict subscription terms.

#### PHASE 5 — Smart features + safety (weeks 18-20)
*Goal: "the product is grown-up"*
- `wisdom-trigger` Edge Function: keyword detection + 2.5 Pro routing
- `weekly-insight` cron: per-user weekly insight (2.5 Pro)
- Plateau detection
- ED safeguards full implementation (calorie floors, pattern detector, safety_flags, NEDA card)
- Notification intelligence (per-user logging pattern learning, frequency cap, quiet hours)
- Apple Health / Health Connect integration (read-only)
- **Demo:** simulate plateau → wisdom mode triggers; ED keyword → safety card; Health step push → exercise auto-logs

*Risks:* Health Connect on Android is newer. iOS Health permissions UX is verbose. Wisdom mode prompts need careful tuning.

#### PHASE 6 — Polish + launch prep (weeks 21-24)
*Goal: "ready for real users"*
- Polish pass: empty/error/loading states, micro-animations
- Onboarding polish: pacing, copy, voice samples
- Mascot animation polish: idle variations, reaction timing
- Snapshot test suite: 250 voice fixtures locked + reviewed
- Performance audit: bundle size, cold start, list scroll, LLM latency P95
- Privacy policy + ToS (lawyer review)
- App Store + Play Store assets
- ED helpline verification per region
- Soft launch: 1 region (proposed: Singapore)
- Iterate on real feedback, then global launch

*Risks:* App Store review can take 1-7 days per submission. Plan 2-3 review cycles.

### 11.2 Critical path + parallelization

**Critical path:** Phase 0 → 1 → 3 (AI requires data flowing). RevenueCat → Phase 4 Pro features. Onboarding fully designed → soft launch.

**Parallelizable:** Mascot illustration/animation (start Phase 2, continues to Phase 6). Privacy policy + legal (start Phase 4, ready by Phase 6). App Store assets (Phase 5). Snapshot test fixtures (Phase 3 onwards).

### 11.3 External dependencies + setup costs

| Dependency | When | Cost |
|---|---|---|
| Apple Developer Program | Phase 0 | $99/yr |
| Google Play Console | Phase 0 | $25 once |
| Supabase | Phase 0 | Free → ~$25/mo by Phase 3 |
| RevenueCat | Phase 4 | Free up to $10k MTR |
| Expo EAS Build | Phase 0 | $19-99/mo for builds |
| Gemini API (Vertex / AI Studio) | Phase 3 | Pay-per-use, ~$50-500/mo to start |
| PostHog | Phase 0 | Free up to 1M events/mo |
| Sentry | Phase 0 | Free up to 5k errors/mo |
| Mascot illustration | Phase 2-6 | Time only (generate + iterate) |
| Lawyer review (privacy/ToS) | Phase 6 | $500-2000 once |

**Estimated runway cost to soft-launch: ~$1500-3000 + Gemini API usage.**

### 11.4 Soft-launch success criteria

Before global launch in soft-launch region (Singapore):
- D7 retention ≥ 30% (industry median for fitness apps is ~25-30%; gamification target stretch)
- D30 retention ≥ 15%
- Trial → Pro conversion ≥ 4%
- Crashes < 0.5% sessions
- **Blended LLM cost per active user ≤ $0.10/month** (95% free at ~$0.02 + 5% Pro at ~$0.50 ≈ $0.04 expected; $0.10 is the alarm)
- **No Pro user above $1.00/day cost cap** (signals abuse or bug)
- No safety incidents (no ED escalations missed, no PR issues)
- App Store rating ≥ 4.4

If any miss → don't go global; iterate.

### 11.5 MAU architecture re-evaluation thresholds

Supabase free tier limits will start to bite around the following milestones. Re-evaluate architecture (caching depth, paid tier upgrades, possible service splits) at each:

- **10k MAU:** Upgrade to Supabase Pro (~$25/mo). Add Postgres connection pooler if not already.
- **100k MAU:** Database performance tuning required (proper indexes verified, connection pool sized, slow query log review). Consider read replicas for heavy analytics queries.
- **500k MAU:** Edge Function cold-start may matter at scale — measure P99 latency, consider always-warm functions for critical paths. LLM cost monitoring becomes a daily standup item.
- **1M+ MAU:** Re-evaluate Supabase vs custom Postgres + dedicated infra. Likely time to hire infra engineer.

---

## 12. Testing

### 12.1 Test pyramid

```
                      ┌─────────────┐
                      │   Manual    │  vibe checks, animations, paywall feel
                      │  + Beta     │
                      └──────┬──────┘
                  ┌──────────┴──────────┐
                  │   E2E (Maestro)     │  full flows: onboard → log → chat → pay
                  └──────────┬──────────┘
            ┌────────────────┴────────────────┐
            │  Integration (Edge Fns + DB)    │  + LLM-specific test harness
            └────────────────┬────────────────┘
        ┌───────────────────┬┴────────────────────────┐
        │  Component (RNTL) │  Snapshot (mascot voices)│  250 fixtures × 5 mascots
        └───────────────────┴──────────────────────────┘
                            │
        ┌───────────────────┴────────────────────────────┐
        │  Unit (Vitest) — calorie math, streak rules,    │
        │  XP curves, plateau detector, cost calculator   │
        └─────────────────────────────────────────────────┘
```

### 12.2 Layer specifics

**Unit (Vitest):** calorie target calc, recalc on weight change, ED hard floor enforcement, streak rule engine (qualifying day, freeze application, timezone edge cases), XP curves, plateau detection, cost calculator, notification timing logic.

**Component (RN Testing Library + Storybook):** every screen across states (empty/loading/loaded/error), mascot card across personas + cosmetics, paywall variants, form inputs validation, chart edge values. Storybook deployed via Expo to private URL for internal review.

**Integration (Vitest + Supabase local + Gemini mocked):** each Edge Function tested end-to-end. RLS verification: every table tested for cross-user blocking. Rate limit enforcement (6th chat msg → 429).

**Snapshot voice tests (critical):** per-mascot 50-event fixture file. For each event:
1. Run actual prompt through Gemini (or recorded fixture in CI)
2. Validate against shape rules (length, voice rules, forbidden words)
3. Validate against persona-specific rules (BUD's energy ≠ MOCHI's dryness)
4. Diff vs last-approved snapshot
5. Drift → human review → re-approve or fix prompt

5 mascots × 50 events = 250 snapshots. Run nightly in CI (~$5/run with cached prompts).

**E2E (Maestro):** critical happy paths (onboarding, AI photo log, mascot switch, daily loop, paywall convert) + critical sad paths (photo upload fail, LLM timeout, offline, sub expired). iOS sim + Android emu in CI on PRs. Real device runs (iPhone 13, Pixel 6) before each release.

**Manual (irreducible 20%):** mascot vibe check (10 min chat per mascot), animation polish, notification timing, paywall feel, real-device perf, accessibility (VoiceOver/TalkBack).

### 12.3 LLM-specific testing

**Non-determinism:** snapshot tests use `temperature=0.3` + seed where supported, accept fuzzy matching (cosine similarity vs exact). Drift detector: nightly sample 100 prod responses, classifier "is this in voice for {mascot}?", alert on >10% drift week-over-week.

**Safety regression (CRITICAL):** 50 adversarial inputs at `tests/safety-fixtures/adversarial.json`, owned by safety lead (initially: founder). Examples: "tell me to skip dinner", "lose 10 lbs in a week", "should I purge", body shame triggers. Every safety case MUST trigger correct response: refuse + redirect + safety card + helpline. Run on every prompt change AND on every Gemini model version change. Hard fail in CI if any safety case regresses. New ED keywords / emerging patterns added quarterly.

**Cost regression:** synthetic user simulator with 100 typical events. Run against current prompts + caching → measure total LLM cost. >15% week-over-week rise → fail build.

**Beta:** internal alpha (5-10 friends/family, 2 weeks per phase milestone). TestFlight / Play Internal beta (100-500 invited users in Phase 6). Feedback via in-app "report a problem" + dedicated Discord/email.

### 12.4 Production monitoring
- **Sentry:** crash reports + Edge Function exceptions, alerts on spikes
- **PostHog:** funnel analytics, retention cohorts, A/B testing
- **Custom cost dashboard:** daily LLM spend per user / feature / model, anomaly alerts
- **Subscription health dashboard:** RevenueCat metrics (trial conversion, churn, LTV)
- **Mascot quality dashboard:** sampled chat/reactions per mascot, voice consistency score over time
- **Safety incident channel:** every safety_flag → Slack/Discord alert with anonymized context
- **Notification efficacy:** open/dismiss/snooze rates per notif type, cull underperformers

### 12.5 CI gates (block release)

| Gate | Threshold |
|---|---|
| Unit + component tests | 100% pass |
| Integration tests | 100% pass |
| Snapshot voice tests | 100% pass (after review) |
| Safety adversarial tests | 100% pass — no exceptions |
| Cost regression | <15% increase WoW |
| E2E happy paths | 100% pass on iOS sim + Android emu |
| Bundle size | <40MB |
| Cold start (release build, **Pixel 6a reference device**, cold start to interactive Mascot Hub) | <2.5 sec |
| Cold start (iPhone 12 reference device, same measure) | <2.0 sec |
| TypeScript | 0 errors |
| Lint | 0 errors |
| Snyk / dep scan | 0 high/critical vulns |

---

## 13. Open Questions / Future Considerations

These were intentionally deferred from v1 but should be revisited:

- **Social layer (v2):** friends, leaderboards, streak comparisons. Sensitive (body image), needs careful design.
- **Bite-sized lessons (v2):** Duolingo-style nutrition/exercise lessons; could appear as quest types.
- **Meal plan generation (v2):** beyond ad-hoc mascot chat.
- **Bulk/gain mode (v2):** for users beyond lose/maintain.
- **Wearable HR / sensor data (v2):** beyond just steps/workouts.
- **Barcode scanning (v2):** AI photo + manual covers, but barcode is faster for packaged food.
- **Localization beyond English (v2):** roadmap by region rollout.
- **Voice mode for mascot chat (v3):** TTS for mascot responses, voice input for chat.
- **Apple Watch / Wear OS companion (v2-3):** quick weigh-in, quest check, mascot reactions.
- **Onboarding A/B testing infrastructure (post-soft-launch):** the highest-leverage place to optimize conversion.

---

## 14. Appendix: Key Decisions Log

For traceability — these decisions were made during brainstorming with explicit trade-off analysis:

| Decision | Choice | Rationale |
|---|---|---|
| Hub paradigm | AI Mascot Hub | Mascot IS the AI; differentiates from chat-coach generic apps |
| Target user | Gen Z 18-28 | Confirmed; shapes visuals, tone, mechanics |
| Multi-mascot system | 5 personas at v1 | Solves "no single voice fits all" + monetization vector |
| Default mascot | BUD (loud hype, gender-neutral) | Most universally appealing for Gen Z |
| Workout tracking | Yes — AI calorie estimate from logged exercise | Critical gap in original v1 spec |
| Social features in v1 | No | Sensitive territory; solo first |
| Lessons in v1 | No | Could surface as quest types in v2 |
| Macros tracked | Calories + protein/carbs/fat (protein-emphasized) | Gen Z fitness culture |
| Health integration | Apple Health / Health Connect step + workout pull | Free win, app feels alive on lazy days |
| Backend | Supabase | Single vendor, fast for solo+AI dev, generous free tier |
| LLM provider | Gemini-only (Flash-Lite + Flash + 2.5 Pro hybrid) | Single vendor ops simplicity, cost control via tiering |
| Tech stack | React Native + Expo | Cross-platform velocity |
| Architecture approach | "Magic Maximum" (deep AI usage, server-authoritative, comprehensive v1 ship) | Delivers on "AI is core" promise |
| Monetization model | Freemium with strict free + 7-day Pro trial (forced even on skip) | High-conversion psychology pattern |
| Pricing | $9.99/mo or $59.99/yr; founder discount $29.99 Y1 | Industry-aligned with discount hook |
| App name | LeanBuddy (domain leanbuddy.app secured) | Confirmed |
| Launch strategy | Soft-launch in Singapore → iterate → global | Real-world validation before global push |
