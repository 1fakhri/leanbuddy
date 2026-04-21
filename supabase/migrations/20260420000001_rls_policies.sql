-- Row Level Security policies for LeanBuddy v1
-- Pattern: users can only access their own rows.
-- Service role (Edge Functions in Phase 3+) bypasses RLS automatically.
-- Note: RLS was ENABLED on all tables in migration 0 (20260420000000); this
-- migration only adds policies that grant access.

-- ---------------------------------------------------------------------------
-- Direct-user-id tables: SELECT/INSERT/UPDATE/DELETE only own rows
-- ---------------------------------------------------------------------------

-- users (auth.uid() = id)
CREATE POLICY users_select_own ON public.users
  FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY users_insert_own ON public.users
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY users_update_own ON public.users
  FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE POLICY users_delete_own ON public.users
  FOR DELETE TO authenticated USING (auth.uid() = id);

-- profiles (auth.uid() = user_id)
CREATE POLICY profiles_select_own ON public.profiles
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY profiles_insert_own ON public.profiles
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY profiles_update_own ON public.profiles
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY profiles_delete_own ON public.profiles
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- The same 4-policy pattern repeats for each user_id-keyed table.
-- Generated via DO block to keep this migration auditable but compact.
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
  -- Insert the public.users shadow row (idempotent).
  -- CHECK constraint allows only 'apple'/'google'. We default to 'apple'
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
