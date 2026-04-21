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
  unlocked_mascots TEXT[] NOT NULL DEFAULT ARRAY['bud', 'peach', 'zen']::TEXT[]
    CHECK (unlocked_mascots <@ ARRAY['bud', 'peach', 'zen', 'mochi', 'grems']::TEXT[]),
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
  payload JSONB NOT NULL
);
-- Dedup: when external_id is provided, prevent exact dupes.
CREATE UNIQUE INDEX idx_health_sync_log_dedup_with_id
  ON public.health_sync_log (user_id, source, data_kind, external_id)
  WHERE external_id IS NOT NULL;
-- IMMUTABLE helper so the partial index below can bucket by UTC day.
CREATE OR REPLACE FUNCTION public.tstz_to_utc_date(ts TIMESTAMPTZ)
  RETURNS DATE LANGUAGE SQL IMMUTABLE STRICT PARALLEL SAFE
  AS $$ SELECT (ts AT TIME ZONE 'UTC')::date $$;
-- Dedup fallback: when external_id is NULL, allow only one row per (user, source, kind, UTC day).
-- Date bucketing prevents true duplicates while still letting the same kind sync once per day.
CREATE UNIQUE INDEX idx_health_sync_log_dedup_no_id
  ON public.health_sync_log (user_id, source, data_kind, public.tstz_to_utc_date(synced_at))
  WHERE external_id IS NULL;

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
CREATE INDEX idx_subscriptions_pro_trial_expires
  ON public.subscriptions (expires_at)
  WHERE tier = 'pro_trial';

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

-- ===========================================================================
-- ENABLE ROW LEVEL SECURITY on all tables (zero-access default).
-- Policies that grant access are added in migration 1 (Task 8).
-- ===========================================================================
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
