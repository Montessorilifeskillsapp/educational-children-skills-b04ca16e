export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      access_code_redemptions: {
        Row: {
          code_id: string
          email: string
          id: string
          redeemed_at: string
          revoked: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          code_id: string
          email: string
          id?: string
          redeemed_at?: string
          revoked?: boolean
          user_id: string
        }
        Update: {
          code_id?: string
          email?: string
          id?: string
          redeemed_at?: string
          revoked?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "access_code_redemptions_code_id_fkey"
            columns: ["code_id"]
            isOneToOne: false
            referencedRelation: "access_codes"
            referencedColumns: ["id"]
          },
        ]
      }
      access_codes: {
        Row: {
          code: string
          created_at: string
          created_by: string | null
          expires_at: string | null
          grant_duration_days: number | null
          id: string
          label: string | null
          max_redemptions: number
          redemption_count: number
          revoked: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          grant_duration_days?: number | null
          id?: string
          label?: string | null
          max_redemptions?: number
          redemption_count?: number
          revoked?: boolean
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          grant_duration_days?: number | null
          id?: string
          label?: string | null
          max_redemptions?: number
          redemption_count?: number
          revoked?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      activity_sessions: {
        Row: {
          child_id: string | null
          completed: boolean
          created_at: string
          duration_minutes: number
          id: string
          notes: string | null
          skill_id: string
        }
        ComputedFields: never
        Insert: {
          child_id?: string | null
          completed?: boolean
          created_at?: string
          duration_minutes?: number
          id?: string
          notes?: string | null
          skill_id: string
        }
        Update: {
          child_id?: string | null
          completed?: boolean
          created_at?: string
          duration_minutes?: number
          id?: string
          notes?: string | null
          skill_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "activity_sessions_child_id_fkey"
            columns: ["child_id"]
            isOneToOne: false
            referencedRelation: "child_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      activity_videos: {
        Row: {
          active: boolean
          created_at: string
          duration_seconds: number | null
          free_preview: boolean
          id: string
          section_key: string | null
          skill_id: string
          storage_path: string
          thumbnail_path: string | null
          title: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          duration_seconds?: number | null
          free_preview?: boolean
          id?: string
          section_key?: string | null
          skill_id: string
          storage_path: string
          thumbnail_path?: string | null
          title?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          duration_seconds?: number | null
          free_preview?: boolean
          id?: string
          section_key?: string | null
          skill_id?: string
          storage_path?: string
          thumbnail_path?: string | null
          title?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      analytics_events: {
        Row: {
          anon_id: string | null
          created_at: string
          event: string
          id: number
          path: string | null
          properties: NonNullable<Json>
          referrer: string | null
          user_agent: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          anon_id?: string | null
          created_at?: string
          event: string
          id?: number
          path?: string | null
          properties?: NonNullable<Json>
          referrer?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          anon_id?: string | null
          created_at?: string
          event?: string
          id?: number
          path?: string | null
          properties?: NonNullable<Json>
          referrer?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      calendar_events: {
        Row: {
          child_id: string
          completed: boolean
          created_at: string
          duration_minutes: number
          id: string
          notes: string | null
          reminder_sent: boolean
          skill_id: string
          starts_at: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          child_id: string
          completed?: boolean
          created_at?: string
          duration_minutes?: number
          id?: string
          notes?: string | null
          reminder_sent?: boolean
          skill_id: string
          starts_at: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          child_id?: string
          completed?: boolean
          created_at?: string
          duration_minutes?: number
          id?: string
          notes?: string | null
          reminder_sent?: boolean
          skill_id?: string
          starts_at?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "calendar_events_child_id_fkey"
            columns: ["child_id"]
            isOneToOne: false
            referencedRelation: "child_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      child_goals: {
        Row: {
          area: string | null
          child_id: string
          created_at: string
          due_notified: boolean
          id: string
          priority: number
          reached_notified: boolean
          skill_ids: string[]
          sort_order: number
          status: string
          target_date: string | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          area?: string | null
          child_id: string
          created_at?: string
          due_notified?: boolean
          id?: string
          priority?: number
          reached_notified?: boolean
          skill_ids?: string[]
          sort_order?: number
          status?: string
          target_date?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          area?: string | null
          child_id?: string
          created_at?: string
          due_notified?: boolean
          id?: string
          priority?: number
          reached_notified?: boolean
          skill_ids?: string[]
          sort_order?: number
          status?: string
          target_date?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "child_goals_child_id_fkey"
            columns: ["child_id"]
            isOneToOne: false
            referencedRelation: "child_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      child_profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          date_of_birth: string
          id: string
          is_covered: boolean
          name: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          date_of_birth: string
          id?: string
          is_covered?: boolean
          name: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          date_of_birth?: string
          id?: string
          is_covered?: boolean
          name?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      classroom_staff: {
        Row: {
          classroom_id: string
          member_id: string
        }
        ComputedFields: never
        Insert: {
          classroom_id: string
          member_id: string
        }
        Update: {
          classroom_id?: string
          member_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "classroom_staff_classroom_id_fkey"
            columns: ["classroom_id"]
            isOneToOne: false
            referencedRelation: "classrooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "classroom_staff_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "school_members"
            referencedColumns: ["id"]
          },
        ]
      }
      classrooms: {
        Row: {
          age_group: string | null
          created_at: string
          id: string
          lead_member_id: string | null
          name: string
          school_id: string
          seat_limit: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          age_group?: string | null
          created_at?: string
          id?: string
          lead_member_id?: string | null
          name: string
          school_id: string
          seat_limit?: number | null
          updated_at?: string
        }
        Update: {
          age_group?: string | null
          created_at?: string
          id?: string
          lead_member_id?: string | null
          name?: string
          school_id?: string
          seat_limit?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "classrooms_lead_member_id_fkey"
            columns: ["lead_member_id"]
            isOneToOne: false
            referencedRelation: "school_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "classrooms_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      consultation_requests: {
        Row: {
          child_age: string | null
          confirmation_sent_at: string | null
          created_at: string
          email: string
          id: string
          name: string
          owner_notified_at: string | null
          package: string
          preferred_times: string | null
          topics: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          child_age?: string | null
          confirmation_sent_at?: string | null
          created_at?: string
          email: string
          id?: string
          name: string
          owner_notified_at?: string | null
          package?: string
          preferred_times?: string | null
          topics: string
          user_id?: string | null
        }
        Update: {
          child_age?: string | null
          confirmation_sent_at?: string | null
          created_at?: string
          email?: string
          id?: string
          name?: string
          owner_notified_at?: string | null
          package?: string
          preferred_times?: string | null
          topics?: string
          user_id?: string | null
        }
        Relationships: []
      }
      email_confirmation_requests: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          token_hash: string
          used_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          id?: string
          token_hash: string
          used_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          token_hash?: string
          used_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      email_schedule: {
        Row: {
          attempts: number
          created_at: string
          email: string
          id: string
          last_error: string | null
          send_at: string
          sent_at: string | null
          template_name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          created_at?: string
          email: string
          id?: string
          last_error?: string | null
          send_at: string
          sent_at?: string | null
          template_name: string
          user_id: string
        }
        Update: {
          attempts?: number
          created_at?: string
          email?: string
          id?: string
          last_error?: string | null
          send_at?: string
          sent_at?: string | null
          template_name?: string
          user_id?: string
        }
        Relationships: []
      }
      leads: {
        Row: {
          created_at: string
          email: string
          id: string
          source: string
          utm: Json | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          source?: string
          utm?: Json | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          source?: string
          utm?: Json | null
        }
        Relationships: []
      }
      lesson_plan_items: {
        Row: {
          classroom_id: string
          created_at: string
          done: boolean
          id: string
          notes: string | null
          plan_date: string
          school_id: string
          skill_id: string
          student_ids: string[]
        }
        ComputedFields: never
        Insert: {
          classroom_id: string
          created_at?: string
          done?: boolean
          id?: string
          notes?: string | null
          plan_date: string
          school_id: string
          skill_id: string
          student_ids?: string[]
        }
        Update: {
          classroom_id?: string
          created_at?: string
          done?: boolean
          id?: string
          notes?: string | null
          plan_date?: string
          school_id?: string
          skill_id?: string
          student_ids?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "lesson_plan_items_classroom_id_fkey"
            columns: ["classroom_id"]
            isOneToOne: false
            referencedRelation: "classrooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_plan_items_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      material_links: {
        Row: {
          active: boolean
          affiliate_tag: string | null
          amazon_url: string | null
          created_at: string
          display_name: string | null
          home_alternatives: string | null
          id: string
          image_url: string | null
          material_key: string
          notes: string | null
          updated_at: string
          vendor: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          affiliate_tag?: string | null
          amazon_url?: string | null
          created_at?: string
          display_name?: string | null
          home_alternatives?: string | null
          id?: string
          image_url?: string | null
          material_key: string
          notes?: string | null
          updated_at?: string
          vendor?: string | null
        }
        Update: {
          active?: boolean
          affiliate_tag?: string | null
          amazon_url?: string | null
          created_at?: string
          display_name?: string | null
          home_alternatives?: string | null
          id?: string
          image_url?: string | null
          material_key?: string
          notes?: string | null
          updated_at?: string
          vendor?: string | null
        }
        Relationships: []
      }
      notification_preferences: {
        Row: {
          activity_reminder_minutes: number
          activity_reminders: boolean
          created_at: string
          daily_reminder: boolean
          daily_reminder_time: string
          email_enabled: boolean
          goal_alerts: boolean
          last_daily_sent: string | null
          last_weekly_sent: string | null
          push_enabled: boolean
          timezone: string
          updated_at: string
          user_id: string
          weekly_report: boolean
          weekly_report_day: number
        }
        ComputedFields: never
        Insert: {
          activity_reminder_minutes?: number
          activity_reminders?: boolean
          created_at?: string
          daily_reminder?: boolean
          daily_reminder_time?: string
          email_enabled?: boolean
          goal_alerts?: boolean
          last_daily_sent?: string | null
          last_weekly_sent?: string | null
          push_enabled?: boolean
          timezone?: string
          updated_at?: string
          user_id: string
          weekly_report?: boolean
          weekly_report_day?: number
        }
        Update: {
          activity_reminder_minutes?: number
          activity_reminders?: boolean
          created_at?: string
          daily_reminder?: boolean
          daily_reminder_time?: string
          email_enabled?: boolean
          goal_alerts?: boolean
          last_daily_sent?: string | null
          last_weekly_sent?: string | null
          push_enabled?: boolean
          timezone?: string
          updated_at?: string
          user_id?: string
          weekly_report?: boolean
          weekly_report_day?: number
        }
        Relationships: []
      }
      password_reset_requests: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          token_hash: string
          used_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          id?: string
          token_hash: string
          used_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          token_hash?: string
          used_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      push_tokens: {
        Row: {
          created_at: string
          id: string
          platform: string
          token: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          platform: string
          token: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          platform?: string
          token?: string
          user_id?: string
        }
        Relationships: []
      }
      school_audit_log: {
        Row: {
          action: string
          actor_email: string | null
          actor_id: string
          created_at: string
          detail: string | null
          id: number
          school_id: string | null
          target_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_email?: string | null
          actor_id: string
          created_at?: string
          detail?: string | null
          id?: never
          school_id?: string | null
          target_id?: string | null
        }
        Update: {
          action?: string
          actor_email?: string | null
          actor_id?: string
          created_at?: string
          detail?: string | null
          id?: never
          school_id?: string | null
          target_id?: string | null
        }
        Relationships: []
      }
      school_invites: {
        Row: {
          accepted_at: string | null
          classroom_ids: string[]
          created_at: string
          email: string
          id: string
          role: Database["public"]["Enums"]["school_role"]
          school_id: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          classroom_ids?: string[]
          created_at?: string
          email: string
          id?: string
          role: Database["public"]["Enums"]["school_role"]
          school_id: string
        }
        Update: {
          accepted_at?: string | null
          classroom_ids?: string[]
          created_at?: string
          email?: string
          id?: string
          role?: Database["public"]["Enums"]["school_role"]
          school_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "school_invites_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      school_members: {
        Row: {
          created_at: string
          email: string
          full_name: string | null
          id: string
          role: Database["public"]["Enums"]["school_role"]
          school_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          full_name?: string | null
          id?: string
          role: Database["public"]["Enums"]["school_role"]
          school_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string | null
          id?: string
          role?: Database["public"]["Enums"]["school_role"]
          school_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "school_members_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      school_students: {
        Row: {
          archived: boolean
          classroom_id: string
          created_at: string
          date_of_birth: string | null
          family_email: string | null
          health_notes: string | null
          id: string
          name: string
          parent_access_enabled: boolean
          parent_one_full_name: string | null
          parent_two_full_name: string | null
          school_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived?: boolean
          classroom_id: string
          created_at?: string
          date_of_birth?: string | null
          family_email?: string | null
          health_notes?: string | null
          id?: string
          name: string
          parent_access_enabled?: boolean
          parent_one_full_name?: string | null
          parent_two_full_name?: string | null
          school_id: string
          updated_at?: string
        }
        Update: {
          archived?: boolean
          classroom_id?: string
          created_at?: string
          date_of_birth?: string | null
          family_email?: string | null
          health_notes?: string | null
          id?: string
          name?: string
          parent_access_enabled?: boolean
          parent_one_full_name?: string | null
          parent_two_full_name?: string | null
          school_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "school_students_classroom_id_fkey"
            columns: ["classroom_id"]
            isOneToOne: false
            referencedRelation: "classrooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "school_students_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      schools: {
        Row: {
          active: boolean
          backup_frequency: string
          backup_reminders_sent: string[]
          contact_email: string | null
          created_at: string
          id: string
          name: string
          policies: NonNullable<Json>
          seat_limit: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          backup_frequency?: string
          backup_reminders_sent?: string[]
          contact_email?: string | null
          created_at?: string
          id?: string
          name: string
          policies?: NonNullable<Json>
          seat_limit?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          backup_frequency?: string
          backup_reminders_sent?: string[]
          contact_email?: string | null
          created_at?: string
          id?: string
          name?: string
          policies?: NonNullable<Json>
          seat_limit?: number
          updated_at?: string
        }
        Relationships: []
      }
      skill_progress: {
        Row: {
          child_id: string | null
          completed: boolean
          completed_at: string | null
          created_at: string
          id: string
          notes: string | null
          skill_category: string
          skill_id: string
          steps_completed: number[] | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          child_id?: string | null
          completed?: boolean
          completed_at?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          skill_category: string
          skill_id: string
          steps_completed?: number[] | null
          updated_at?: string
        }
        Update: {
          child_id?: string | null
          completed?: boolean
          completed_at?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          skill_category?: string
          skill_id?: string
          steps_completed?: number[] | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "skill_progress_child_id_fkey"
            columns: ["child_id"]
            isOneToOne: false
            referencedRelation: "child_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      song_purchases: {
        Row: {
          email: string
          id: string
          product: string
          purchased_at: string
          stripe_session_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          email: string
          id?: string
          product?: string
          purchased_at?: string
          stripe_session_id?: string | null
          user_id: string
        }
        Update: {
          email?: string
          id?: string
          product?: string
          purchased_at?: string
          stripe_session_id?: string | null
          user_id?: string
        }
        Relationships: []
      }
      songs: {
        Row: {
          active: boolean
          album_key: string
          cover_path: string | null
          created_at: string
          description: string | null
          duration_seconds: number | null
          id: string
          preview_path: string | null
          preview_start_seconds: number
          sort_order: number
          storage_path: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          album_key?: string
          cover_path?: string | null
          created_at?: string
          description?: string | null
          duration_seconds?: number | null
          id?: string
          preview_path?: string | null
          preview_start_seconds?: number
          sort_order?: number
          storage_path: string
          title: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          album_key?: string
          cover_path?: string | null
          created_at?: string
          description?: string | null
          duration_seconds?: number | null
          id?: string
          preview_path?: string | null
          preview_start_seconds?: number
          sort_order?: number
          storage_path?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      stripe_webhook_events: {
        Row: {
          event_type: string
          id: number
          livemode: boolean
          payload: NonNullable<Json>
          processed_at: string
          stripe_event_id: string
        }
        ComputedFields: never
        Insert: {
          event_type: string
          id?: number
          livemode?: boolean
          payload: NonNullable<Json>
          processed_at?: string
          stripe_event_id: string
        }
        Update: {
          event_type?: string
          id?: number
          livemode?: boolean
          payload?: NonNullable<Json>
          processed_at?: string
          stripe_event_id?: string
        }
        Relationships: []
      }
      student_observations: {
        Row: {
          author_id: string | null
          body: string
          edited_at: string | null
          edited_by: string | null
          id: string
          observed_at: string
          school_id: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          body: string
          edited_at?: string | null
          edited_by?: string | null
          id?: string
          observed_at?: string
          school_id: string
          student_id: string
        }
        Update: {
          author_id?: string | null
          body?: string
          edited_at?: string | null
          edited_by?: string | null
          id?: string
          observed_at?: string
          school_id?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_observations_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_observations_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "school_students"
            referencedColumns: ["id"]
          },
        ]
      }
      student_progress: {
        Row: {
          id: string
          note: string | null
          presented_at: string
          school_id: string
          skill_id: string
          status: string
          student_id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          note?: string | null
          presented_at?: string
          school_id: string
          skill_id: string
          status?: string
          student_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: string
          note?: string | null
          presented_at?: string
          school_id?: string
          skill_id?: string
          status?: string
          student_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "student_progress_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_progress_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "school_students"
            referencedColumns: ["id"]
          },
        ]
      }
      student_progress_entries: {
        Row: {
          created_at: string
          id: string
          note: string | null
          recorded_at: string
          recorded_by: string | null
          school_id: string
          skill_id: string
          status: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          note?: string | null
          recorded_at?: string
          recorded_by?: string | null
          school_id: string
          skill_id: string
          status: string
          student_id: string
        }
        Update: {
          created_at?: string
          id?: string
          note?: string | null
          recorded_at?: string
          recorded_by?: string | null
          school_id?: string
          skill_id?: string
          status?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_progress_entries_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_progress_entries_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "school_students"
            referencedColumns: ["id"]
          },
        ]
      }
      student_reports: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          period_end: string
          period_start: string
          school_id: string
          sent_at: string | null
          sent_to: string | null
          student_id: string
          summary: NonNullable<Json>
          updated_at: string | null
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          period_end: string
          period_start: string
          school_id: string
          sent_at?: string | null
          sent_to?: string | null
          student_id: string
          summary?: NonNullable<Json>
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          period_end?: string
          period_start?: string
          school_id?: string
          sent_at?: string | null
          sent_to?: string | null
          student_id?: string
          summary?: NonNullable<Json>
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "student_reports_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_reports_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "school_students"
            referencedColumns: ["id"]
          },
        ]
      }
      subscribers: {
        Row: {
          child_addons: number
          created_at: string
          email: string
          id: string
          last_payment_error_at: string | null
          last_payment_error_code: string | null
          last_payment_error_message: string | null
          platform: string | null
          provider: string | null
          revenuecat_app_user_id: string | null
          revenuecat_entitlement: string | null
          revenuecat_product_id: string | null
          store_child_addons: number
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          subscribed: boolean
          subscription_end: string | null
          subscription_status: string | null
          subscription_tier: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          child_addons?: number
          created_at?: string
          email: string
          id?: string
          last_payment_error_at?: string | null
          last_payment_error_code?: string | null
          last_payment_error_message?: string | null
          platform?: string | null
          provider?: string | null
          revenuecat_app_user_id?: string | null
          revenuecat_entitlement?: string | null
          revenuecat_product_id?: string | null
          store_child_addons?: number
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          subscribed?: boolean
          subscription_end?: string | null
          subscription_status?: string | null
          subscription_tier?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          child_addons?: number
          created_at?: string
          email?: string
          id?: string
          last_payment_error_at?: string | null
          last_payment_error_code?: string | null
          last_payment_error_message?: string | null
          platform?: string | null
          provider?: string | null
          revenuecat_app_user_id?: string | null
          revenuecat_entitlement?: string | null
          revenuecat_product_id?: string | null
          store_child_addons?: number
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          subscribed?: boolean
          subscription_end?: string | null
          subscription_status?: string | null
          subscription_tier?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      subscription_renewal_notices: {
        Row: {
          email: string
          period_end: string
          sent_at: string
          stripe_subscription_id: string
        }
        ComputedFields: never
        Insert: {
          email: string
          period_end: string
          sent_at?: string
          stripe_subscription_id: string
        }
        Update: {
          email?: string
          period_end?: string
          sent_at?: string
          stripe_subscription_id?: string
        }
        Relationships: []
      }
      user_profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string
          full_name: string | null
          id: string
          subscription_status: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email: string
          full_name?: string | null
          id?: string
          subscription_status?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string
          full_name?: string | null
          id?: string
          subscription_status?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      weekly_reports: {
        Row: {
          child_id: string
          created_at: string
          emailed_at: string | null
          id: string
          summary: NonNullable<Json>
          user_id: string
          week_start: string
        }
        ComputedFields: never
        Insert: {
          child_id: string
          created_at?: string
          emailed_at?: string | null
          id?: string
          summary?: NonNullable<Json>
          user_id: string
          week_start: string
        }
        Update: {
          child_id?: string
          created_at?: string
          emailed_at?: string | null
          id?: string
          summary?: NonNullable<Json>
          user_id?: string
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "weekly_reports_child_id_fkey"
            columns: ["child_id"]
            isOneToOne: false
            referencedRelation: "child_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      activity_videos_public: {
        Row: {
          duration_seconds: number | null
          free_preview: boolean | null
          section_key: string | null
          skill_id: string | null
          thumbnail_path: string | null
          title: string | null
        }
        ComputedFields: never
        Insert: {
          duration_seconds?: number | null
          free_preview?: boolean | null
          section_key?: string | null
          skill_id?: string | null
          thumbnail_path?: string | null
          title?: string | null
        }
        Update: {
          duration_seconds?: number | null
          free_preview?: boolean | null
          section_key?: string | null
          skill_id?: string | null
          thumbnail_path?: string | null
          title?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      auth_user_id_for_email: { Args: { _email: string }; Returns: string }
      child_allowance: { Args: { _user_id: string }; Returns: number }
      erase_school_student: {
        Args: { _actor_email: string; _actor_id: string; _student_id: string }
        Returns: undefined
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      internal_get_secret: { Args: { p_name: string }; Returns: string }
      is_client_request: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_school_member: { Args: { _school_id: string }; Returns: boolean }
      reconcile_child_coverage: {
        Args: { _user_id: string }
        Returns: undefined
      }
      revoke_all_user_sessions: {
        Args: { _user_id: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "user"
      school_role: "school_admin" | "teacher" | "assistant"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user"],
      school_role: ["school_admin", "teacher", "assistant"],
    },
  },
} as const
