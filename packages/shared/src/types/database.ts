export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      cached_mascot_reactions: {
        Row: {
          created_at: string
          event_type: string
          id: string
          mascot_id: string
          persona_seed: string
          response_text: string
        }
        Insert: {
          created_at?: string
          event_type: string
          id?: string
          mascot_id: string
          persona_seed: string
          response_text: string
        }
        Update: {
          created_at?: string
          event_type?: string
          id?: string
          mascot_id?: string
          persona_seed?: string
          response_text?: string
        }
        Relationships: []
      }
      calorie_targets: {
        Row: {
          daily_calories: number
          daily_carbs_g: number
          daily_fat_g: number
          daily_protein_g: number
          effective_from: string
          id: string
          recalc_reason: string
          user_id: string
        }
        Insert: {
          daily_calories: number
          daily_carbs_g: number
          daily_fat_g: number
          daily_protein_g: number
          effective_from?: string
          id?: string
          recalc_reason: string
          user_id: string
        }
        Update: {
          daily_calories?: number
          daily_carbs_g?: number
          daily_fat_g?: number
          daily_protein_g?: number
          effective_from?: string
          id?: string
          recalc_reason?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "calorie_targets_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_quests: {
        Row: {
          cost_usd_micros: number
          for_date: string
          generated_at: string
          generated_by_model: string | null
          id: string
          quest_data: Json
          user_id: string
        }
        Insert: {
          cost_usd_micros?: number
          for_date: string
          generated_at?: string
          generated_by_model?: string | null
          id?: string
          quest_data: Json
          user_id: string
        }
        Update: {
          cost_usd_micros?: number
          for_date?: string
          generated_at?: string
          generated_by_model?: string | null
          id?: string
          quest_data?: Json
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_quests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      exercises: {
        Row: {
          activity_type: string
          calories_burned: number
          distance_km: number | null
          duration_min: number
          id: string
          intensity_rpe: number | null
          logged_at: string
          raw_input: string | null
          source: string
          user_id: string
        }
        Insert: {
          activity_type: string
          calories_burned: number
          distance_km?: number | null
          duration_min: number
          id?: string
          intensity_rpe?: number | null
          logged_at?: string
          raw_input?: string | null
          source: string
          user_id: string
        }
        Update: {
          activity_type?: string
          calories_burned?: number
          distance_km?: number | null
          duration_min?: number
          id?: string
          intensity_rpe?: number | null
          logged_at?: string
          raw_input?: string | null
          source?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "exercises_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      health_sync_log: {
        Row: {
          data_kind: string
          external_id: string | null
          id: string
          payload: Json
          source: string
          synced_at: string
          user_id: string
        }
        Insert: {
          data_kind: string
          external_id?: string | null
          id?: string
          payload: Json
          source: string
          synced_at?: string
          user_id: string
        }
        Update: {
          data_kind?: string
          external_id?: string | null
          id?: string
          payload?: Json
          source?: string
          synced_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "health_sync_log_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      level_thresholds: {
        Row: {
          level: number
          xp_required: number
        }
        Insert: {
          level: number
          xp_required: number
        }
        Update: {
          level?: number
          xp_required?: number
        }
        Relationships: []
      }
      llm_usage_daily: {
        Row: {
          breakdown_by_model: Json
          call_count: number
          day: string
          total_cost_micros: number
          user_id: string
        }
        Insert: {
          breakdown_by_model?: Json
          call_count?: number
          day: string
          total_cost_micros?: number
          user_id: string
        }
        Update: {
          breakdown_by_model?: Json
          call_count?: number
          day?: string
          total_cost_micros?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "llm_usage_daily_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      mascot_chat_messages: {
        Row: {
          content: string
          cost_usd_micros: number
          created_at: string
          id: string
          mascot_id: string
          model_used: string | null
          role: string
          triggered_wisdom_mode: boolean
          user_id: string
        }
        Insert: {
          content: string
          cost_usd_micros?: number
          created_at?: string
          id?: string
          mascot_id: string
          model_used?: string | null
          role: string
          triggered_wisdom_mode?: boolean
          user_id: string
        }
        Update: {
          content?: string
          cost_usd_micros?: number
          created_at?: string
          id?: string
          mascot_id?: string
          model_used?: string | null
          role?: string
          triggered_wisdom_mode?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mascot_chat_messages_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      mascot_state: {
        Row: {
          active_mascot_id: string
          last_switched_at: string | null
          level: number
          unlocked_cosmetics: Json
          unlocked_mascots: string[]
          user_id: string
          xp: number
        }
        Insert: {
          active_mascot_id?: string
          last_switched_at?: string | null
          level?: number
          unlocked_cosmetics?: Json
          unlocked_mascots?: string[]
          user_id: string
          xp?: number
        }
        Update: {
          active_mascot_id?: string
          last_switched_at?: string | null
          level?: number
          unlocked_cosmetics?: Json
          unlocked_mascots?: string[]
          user_id?: string
          xp?: number
        }
        Relationships: [
          {
            foreignKeyName: "mascot_state_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      meals: {
        Row: {
          calories: number
          carbs_g: number
          confidence: number | null
          fat_g: number
          food_name: string
          id: string
          logged_at: string
          meal_type: string
          notes: string | null
          photo_storage_path: string | null
          protein_g: number
          source: string
          user_corrected: boolean
          user_id: string
        }
        Insert: {
          calories: number
          carbs_g?: number
          confidence?: number | null
          fat_g?: number
          food_name: string
          id?: string
          logged_at?: string
          meal_type: string
          notes?: string | null
          photo_storage_path?: string | null
          protein_g?: number
          source: string
          user_corrected?: boolean
          user_id: string
        }
        Update: {
          calories?: number
          carbs_g?: number
          confidence?: number | null
          fat_g?: number
          food_name?: string
          id?: string
          logged_at?: string
          meal_type?: string
          notes?: string | null
          photo_storage_path?: string | null
          protein_g?: number
          source?: string
          user_corrected?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meals_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_preferences: {
        Row: {
          max_per_day: number
          notif_types_enabled: Json
          push_enabled: boolean
          quiet_hours_end: string
          quiet_hours_start: string
          user_id: string
        }
        Insert: {
          max_per_day?: number
          notif_types_enabled?: Json
          push_enabled?: boolean
          quiet_hours_end?: string
          quiet_hours_start?: string
          user_id: string
        }
        Update: {
          max_per_day?: number
          notif_types_enabled?: Json
          push_enabled?: boolean
          quiet_hours_end?: string
          quiet_hours_start?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          activity_level: number
          age: number | null
          goal_mode: string
          goal_weight_kg: number | null
          height_cm: number | null
          onboarded_at: string | null
          sex: string | null
          target_pace_kg_per_week: number
          tone_preference: string
          user_id: string
        }
        Insert: {
          activity_level?: number
          age?: number | null
          goal_mode?: string
          goal_weight_kg?: number | null
          height_cm?: number | null
          onboarded_at?: string | null
          sex?: string | null
          target_pace_kg_per_week?: number
          tone_preference?: string
          user_id: string
        }
        Update: {
          activity_level?: number
          age?: number | null
          goal_mode?: string
          goal_weight_kg?: number | null
          height_cm?: number | null
          onboarded_at?: string | null
          sex?: string | null
          target_pace_kg_per_week?: number
          tone_preference?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      quest_completions: {
        Row: {
          completed_at: string
          daily_quest_id: string
          id: string
          quest_id_within_set: string
          xp_awarded: number
        }
        Insert: {
          completed_at?: string
          daily_quest_id: string
          id?: string
          quest_id_within_set: string
          xp_awarded: number
        }
        Update: {
          completed_at?: string
          daily_quest_id?: string
          id?: string
          quest_id_within_set?: string
          xp_awarded?: number
        }
        Relationships: [
          {
            foreignKeyName: "quest_completions_daily_quest_id_fkey"
            columns: ["daily_quest_id"]
            isOneToOne: false
            referencedRelation: "daily_quests"
            referencedColumns: ["id"]
          },
        ]
      }
      safety_flags: {
        Row: {
          acknowledged_at: string | null
          data: Json
          flag_type: string
          id: string
          resources_shown: boolean
          triggered_at: string
          user_id: string
        }
        Insert: {
          acknowledged_at?: string | null
          data?: Json
          flag_type: string
          id?: string
          resources_shown?: boolean
          triggered_at?: string
          user_id: string
        }
        Update: {
          acknowledged_at?: string | null
          data?: Json
          flag_type?: string
          id?: string
          resources_shown?: boolean
          triggered_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "safety_flags_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      streak_freeze_log: {
        Row: {
          id: string
          reason: string
          used_at: string
          user_id: string
        }
        Insert: {
          id?: string
          reason: string
          used_at?: string
          user_id: string
        }
        Update: {
          id?: string
          reason?: string
          used_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "streak_freeze_log_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      streaks: {
        Row: {
          current_streak_days: number
          freezes_remaining: number
          last_qualifying_day: string | null
          longest_streak_days: number
          user_id: string
        }
        Insert: {
          current_streak_days?: number
          freezes_remaining?: number
          last_qualifying_day?: string | null
          longest_streak_days?: number
          user_id: string
        }
        Update: {
          current_streak_days?: number
          freezes_remaining?: number
          last_qualifying_day?: string | null
          longest_streak_days?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "streaks_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          expires_at: string | null
          region_pricing_tier: string | null
          revenue_cat_id: string | null
          tier: string
          updated_at: string
          user_id: string
        }
        Insert: {
          expires_at?: string | null
          region_pricing_tier?: string | null
          revenue_cat_id?: string | null
          tier?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          expires_at?: string | null
          region_pricing_tier?: string | null
          revenue_cat_id?: string | null
          tier?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      users: {
        Row: {
          auth_provider: string
          created_at: string
          dietary_modes: Json
          email: string | null
          email_is_relay: boolean
          founder_offer_expires_at: string | null
          id: string
          locale: string
          region: string | null
          timezone: string
          unit_system: string
        }
        Insert: {
          auth_provider: string
          created_at?: string
          dietary_modes?: Json
          email?: string | null
          email_is_relay?: boolean
          founder_offer_expires_at?: string | null
          id: string
          locale?: string
          region?: string | null
          timezone?: string
          unit_system?: string
        }
        Update: {
          auth_provider?: string
          created_at?: string
          dietary_modes?: Json
          email?: string | null
          email_is_relay?: boolean
          founder_offer_expires_at?: string | null
          id?: string
          locale?: string
          region?: string | null
          timezone?: string
          unit_system?: string
        }
        Relationships: []
      }
      weekly_insights: {
        Row: {
          cost_usd_micros: number
          id: string
          metrics: Json
          model_used: string
          summary_text: string
          user_id: string
          week_starting: string
        }
        Insert: {
          cost_usd_micros?: number
          id?: string
          metrics: Json
          model_used: string
          summary_text: string
          user_id: string
          week_starting: string
        }
        Update: {
          cost_usd_micros?: number
          id?: string
          metrics?: Json
          model_used?: string
          summary_text?: string
          user_id?: string
          week_starting?: string
        }
        Relationships: [
          {
            foreignKeyName: "weekly_insights_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      weights: {
        Row: {
          id: string
          logged_at: string
          note: string | null
          source: string
          user_id: string
          weight_kg: number
        }
        Insert: {
          id?: string
          logged_at?: string
          note?: string | null
          source: string
          user_id: string
          weight_kg: number
        }
        Update: {
          id?: string
          logged_at?: string
          note?: string | null
          source?: string
          user_id?: string
          weight_kg?: number
        }
        Relationships: [
          {
            foreignKeyName: "weights_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      tstz_to_utc_date: { Args: { ts: string }; Returns: string }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const

