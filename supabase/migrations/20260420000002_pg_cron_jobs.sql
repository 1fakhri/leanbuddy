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
