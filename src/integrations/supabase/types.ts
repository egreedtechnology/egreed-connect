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
    PostgrestVersion: "14.15"
  }
  public: {
    Tables: {
      account_backup_codes: {
        Row: {
          code_hash: string
          created_at: string
          id: string
          used_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          code_hash: string
          created_at?: string
          id?: string
          used_at?: string | null
          user_id: string
        }
        Update: {
          code_hash?: string
          created_at?: string
          id?: string
          used_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      account_recovery_limits: {
        Row: {
          attempts: number
          bucket_hash: string
          window_start: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          bucket_hash: string
          window_start?: string
        }
        Update: {
          attempts?: number
          bucket_hash?: string
          window_start?: string
        }
        Relationships: []
      }
      api_keys: {
        Row: {
          created_at: string
          environment: string
          expires_at: string | null
          id: string
          key_hash: string
          key_prefix: string
          last_used_at: string | null
          name: string
          owner_id: string
          revoked_at: string | null
          scopes: string[]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          environment?: string
          expires_at?: string | null
          id?: string
          key_hash: string
          key_prefix: string
          last_used_at?: string | null
          name: string
          owner_id: string
          revoked_at?: string | null
          scopes?: string[]
        }
        Update: {
          created_at?: string
          environment?: string
          expires_at?: string | null
          id?: string
          key_hash?: string
          key_prefix?: string
          last_used_at?: string | null
          name?: string
          owner_id?: string
          revoked_at?: string | null
          scopes?: string[]
        }
        Relationships: []
      }
      audit_logs: {
        Row: {
          created_at: string
          description: string | null
          device_label: string | null
          event_category: string
          event_type: string
          id: string
          ip_address: string | null
          location: string | null
          metadata: NonNullable<Json>
          status: string
          user_agent: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          device_label?: string | null
          event_category?: string
          event_type: string
          id?: string
          ip_address?: string | null
          location?: string | null
          metadata?: NonNullable<Json>
          status?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          device_label?: string | null
          event_category?: string
          event_type?: string
          id?: string
          ip_address?: string | null
          location?: string | null
          metadata?: NonNullable<Json>
          status?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      billing_settings: {
        Row: {
          key: string
          updated_at: string
          value: string
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value: string
        }
        Update: {
          key?: string
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      business_user_data: {
        Row: {
          business_id: string
          created_at: string
          data: NonNullable<Json>
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          data?: NonNullable<Json>
          updated_at?: string
          user_id: string
        }
        Update: {
          business_id?: string
          created_at?: string
          data?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      oauth_authorization_codes: {
        Row: {
          client_id: string
          code_challenge: string | null
          code_challenge_method: string | null
          code_hash: string
          created_at: string
          expires_at: string
          id: string
          nonce: string | null
          redirect_uri: string
          scopes: string[]
          used_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          code_challenge?: string | null
          code_challenge_method?: string | null
          code_hash: string
          created_at?: string
          expires_at: string
          id?: string
          nonce?: string | null
          redirect_uri: string
          scopes?: string[]
          used_at?: string | null
          user_id: string
        }
        Update: {
          client_id?: string
          code_challenge?: string | null
          code_challenge_method?: string | null
          code_hash?: string
          created_at?: string
          expires_at?: string
          id?: string
          nonce?: string | null
          redirect_uri?: string
          scopes?: string[]
          used_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      oauth_clients: {
        Row: {
          allow_any_redirect: boolean
          client_id: string
          client_secret_hash: string | null
          client_type: string
          created_at: string
          description: string | null
          homepage_url: string | null
          id: string
          is_active: boolean
          logo_url: string | null
          name: string
          owner_id: string
          redirect_uris: string[]
          scopes: string[]
          secret_last_four: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          allow_any_redirect?: boolean
          client_id: string
          client_secret_hash?: string | null
          client_type?: string
          created_at?: string
          description?: string | null
          homepage_url?: string | null
          id?: string
          is_active?: boolean
          logo_url?: string | null
          name: string
          owner_id: string
          redirect_uris?: string[]
          scopes?: string[]
          secret_last_four?: string | null
          updated_at?: string
        }
        Update: {
          allow_any_redirect?: boolean
          client_id?: string
          client_secret_hash?: string | null
          client_type?: string
          created_at?: string
          description?: string | null
          homepage_url?: string | null
          id?: string
          is_active?: boolean
          logo_url?: string | null
          name?: string
          owner_id?: string
          redirect_uris?: string[]
          scopes?: string[]
          secret_last_four?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      oauth_consents: {
        Row: {
          client_id: string
          created_at: string
          id: string
          scopes: string[]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          id?: string
          scopes?: string[]
          updated_at?: string
          user_id: string
        }
        Update: {
          client_id?: string
          created_at?: string
          id?: string
          scopes?: string[]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      oauth_signing_keys: {
        Row: {
          alg: string
          created_at: string
          id: string
          is_active: boolean
          kid: string
          private_jwk: NonNullable<Json>
          public_jwk: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          alg?: string
          created_at?: string
          id?: string
          is_active?: boolean
          kid: string
          private_jwk: NonNullable<Json>
          public_jwk: NonNullable<Json>
        }
        Update: {
          alg?: string
          created_at?: string
          id?: string
          is_active?: boolean
          kid?: string
          private_jwk?: NonNullable<Json>
          public_jwk?: NonNullable<Json>
        }
        Relationships: []
      }
      oauth_tokens: {
        Row: {
          access_token_hash: string
          client_id: string
          created_at: string
          expires_at: string
          grant_type: string
          id: string
          last_used_at: string | null
          refresh_expires_at: string | null
          refresh_token_hash: string | null
          revoked_at: string | null
          scopes: string[]
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          access_token_hash: string
          client_id: string
          created_at?: string
          expires_at: string
          grant_type?: string
          id?: string
          last_used_at?: string | null
          refresh_expires_at?: string | null
          refresh_token_hash?: string | null
          revoked_at?: string | null
          scopes?: string[]
          user_id?: string | null
        }
        Update: {
          access_token_hash?: string
          client_id?: string
          created_at?: string
          expires_at?: string
          grant_type?: string
          id?: string
          last_used_at?: string | null
          refresh_expires_at?: string | null
          refresh_token_hash?: string | null
          revoked_at?: string | null
          scopes?: string[]
          user_id?: string | null
        }
        Relationships: []
      }
      organization_invitations: {
        Row: {
          accepted_at: string | null
          created_at: string
          email: string
          expires_at: string
          id: string
          invited_by: string
          organization_id: string
          role: Database["public"]["Enums"]["org_role"]
          status: string
          token_hash: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          created_at?: string
          email: string
          expires_at?: string
          id?: string
          invited_by: string
          organization_id: string
          role?: Database["public"]["Enums"]["org_role"]
          status?: string
          token_hash: string
          updated_at?: string
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          invited_by?: string
          organization_id?: string
          role?: Database["public"]["Enums"]["org_role"]
          status?: string
          token_hash?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_invitations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_members: {
        Row: {
          created_at: string
          department: string | null
          id: string
          organization_id: string
          role: Database["public"]["Enums"]["org_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          department?: string | null
          id?: string
          organization_id: string
          role?: Database["public"]["Enums"]["org_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          department?: string | null
          id?: string
          organization_id?: string
          role?: Database["public"]["Enums"]["org_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_members_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          created_at: string
          created_by: string
          id: string
          logo_url: string | null
          name: string
          plan: string
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          logo_url?: string | null
          name: string
          plan?: string
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          logo_url?: string | null
          name?: string
          plan?: string
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      passkeys: {
        Row: {
          counter: number
          created_at: string
          credential_id: string
          id: string
          last_used_at: string | null
          name: string
          public_key: string
          transports: string[]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          counter?: number
          created_at?: string
          credential_id: string
          id?: string
          last_used_at?: string | null
          name?: string
          public_key: string
          transports?: string[]
          user_id: string
        }
        Update: {
          counter?: number
          created_at?: string
          credential_id?: string
          id?: string
          last_used_at?: string | null
          name?: string
          public_key?: string
          transports?: string[]
          user_id?: string
        }
        Relationships: []
      }
      payment_transactions: {
        Row: {
          amount: number
          applied_at: string | null
          confirmation_code: string | null
          created_at: string
          currency: string
          environment: string
          id: string
          merchant_reference: string
          order_tracking_id: string | null
          payment_method: string | null
          plan_id: string
          provider: string
          raw_status: Json | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          applied_at?: string | null
          confirmation_code?: string | null
          created_at?: string
          currency: string
          environment?: string
          id?: string
          merchant_reference: string
          order_tracking_id?: string | null
          payment_method?: string | null
          plan_id: string
          provider?: string
          raw_status?: Json | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          applied_at?: string | null
          confirmation_code?: string | null
          created_at?: string
          currency?: string
          environment?: string
          id?: string
          merchant_reference?: string
          order_tracking_id?: string | null
          payment_method?: string | null
          plan_id?: string
          provider?: string
          raw_status?: Json | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_transactions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "product_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      product_plans: {
        Row: {
          created_at: string
          currency: string
          description: string | null
          features: string[]
          id: string
          is_active: boolean
          is_demo: boolean
          name: string
          period_days: number
          price: number
          product: string
          product_name: string
          sort_order: number
          tier: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          currency?: string
          description?: string | null
          features?: string[]
          id?: string
          is_active?: boolean
          is_demo?: boolean
          name: string
          period_days?: number
          price: number
          product: string
          product_name: string
          sort_order?: number
          tier: string
        }
        Update: {
          created_at?: string
          currency?: string
          description?: string | null
          features?: string[]
          id?: string
          is_active?: boolean
          is_demo?: boolean
          name?: string
          period_days?: number
          price?: number
          product?: string
          product_name?: string
          sort_order?: number
          tier?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          display_name: string | null
          full_name: string | null
          id: string
          job_title: string | null
          locale: string
          phone: string | null
          timezone: string
          updated_at: string
          username: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          full_name?: string | null
          id: string
          job_title?: string | null
          locale?: string
          phone?: string | null
          timezone?: string
          updated_at?: string
          username?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          full_name?: string | null
          id?: string
          job_title?: string | null
          locale?: string
          phone?: string | null
          timezone?: string
          updated_at?: string
          username?: string | null
        }
        Relationships: []
      }
      security_alerts: {
        Row: {
          body: string | null
          created_at: string
          id: string
          is_read: boolean
          severity: string
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          is_read?: boolean
          severity?: string
          title: string
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          is_read?: boolean
          severity?: string
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          created_at: string
          id: string
          plan_id: string
          product: string
          status: string
          updated_at: string
          user_id: string
          valid_until: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          plan_id: string
          product: string
          status?: string
          updated_at?: string
          user_id: string
          valid_until: string
        }
        Update: {
          created_at?: string
          id?: string
          plan_id?: string
          product?: string
          status?: string
          updated_at?: string
          user_id?: string
          valid_until?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "product_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      trusted_devices: {
        Row: {
          browser: string | null
          created_at: string
          device_fingerprint: string
          device_label: string
          device_type: string
          id: string
          ip_address: string | null
          is_trusted: boolean
          last_seen_at: string
          last_sign_in_at: string
          location: string | null
          locked: boolean
          os: string | null
          signout_requested_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          browser?: string | null
          created_at?: string
          device_fingerprint: string
          device_label?: string
          device_type?: string
          id?: string
          ip_address?: string | null
          is_trusted?: boolean
          last_seen_at?: string
          last_sign_in_at?: string
          location?: string | null
          locked?: boolean
          os?: string | null
          signout_requested_at?: string | null
          user_id: string
        }
        Update: {
          browser?: string | null
          created_at?: string
          device_fingerprint?: string
          device_label?: string
          device_type?: string
          id?: string
          ip_address?: string | null
          is_trusted?: boolean
          last_seen_at?: string
          last_sign_in_at?: string
          location?: string | null
          locked?: boolean
          os?: string | null
          signout_requested_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_preferences: {
        Row: {
          allow_analytics: boolean
          created_at: string
          email_product_updates: boolean
          email_security_alerts: boolean
          email_sign_in_alerts: boolean
          profile_visibility: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          allow_analytics?: boolean
          created_at?: string
          email_product_updates?: boolean
          email_security_alerts?: boolean
          email_sign_in_alerts?: boolean
          profile_visibility?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          allow_analytics?: boolean
          created_at?: string
          email_product_updates?: boolean
          email_security_alerts?: boolean
          email_sign_in_alerts?: boolean
          profile_visibility?: string
          updated_at?: string
          user_id?: string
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
      webauthn_challenges: {
        Row: {
          challenge: string
          expires_at: string
          id: string
          kind: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          challenge: string
          expires_at?: string
          id?: string
          kind: string
          user_id?: string | null
        }
        Update: {
          challenge?: string
          expires_at?: string
          id?: string
          kind?: string
          user_id?: string | null
        }
        Relationships: []
      }
      webhook_deliveries: {
        Row: {
          attempt: number
          created_at: string
          duration_ms: number | null
          endpoint_id: string
          error: string | null
          event_type: string
          id: string
          next_retry_at: string | null
          owner_id: string
          payload: NonNullable<Json>
          retried: boolean
          retry_claimed_until: string | null
          retry_of: string | null
          status_code: number | null
          success: boolean
        }
        ComputedFields: never
        Insert: {
          attempt?: number
          created_at?: string
          duration_ms?: number | null
          endpoint_id: string
          error?: string | null
          event_type: string
          id?: string
          next_retry_at?: string | null
          owner_id: string
          payload?: NonNullable<Json>
          retried?: boolean
          retry_claimed_until?: string | null
          retry_of?: string | null
          status_code?: number | null
          success?: boolean
        }
        Update: {
          attempt?: number
          created_at?: string
          duration_ms?: number | null
          endpoint_id?: string
          error?: string | null
          event_type?: string
          id?: string
          next_retry_at?: string | null
          owner_id?: string
          payload?: NonNullable<Json>
          retried?: boolean
          retry_claimed_until?: string | null
          retry_of?: string | null
          status_code?: number | null
          success?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "webhook_deliveries_endpoint_id_fkey"
            columns: ["endpoint_id"]
            isOneToOne: false
            referencedRelation: "webhook_endpoints"
            referencedColumns: ["id"]
          },
        ]
      }
      webhook_endpoints: {
        Row: {
          client_id: string | null
          created_at: string
          description: string | null
          events: string[]
          id: string
          is_active: boolean
          owner_id: string
          secret: string
          secret_last_four: string
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          created_at?: string
          description?: string | null
          events?: string[]
          id?: string
          is_active?: boolean
          owner_id: string
          secret: string
          secret_last_four: string
          updated_at?: string
          url: string
        }
        Update: {
          client_id?: string | null
          created_at?: string
          description?: string | null
          events?: string[]
          id?: string
          is_active?: boolean
          owner_id?: string
          secret?: string
          secret_last_four?: string
          updated_at?: string
          url?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      account_assurance_satisfied: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      allow_account_recovery_attempt: {
        Args: { p_bucket: string }
        Returns: boolean
      }
      apply_verified_payment: {
        Args: {
          _amount: number
          _confirmation: string
          _currency: string
          _method: string
          _raw: Json
          _reference: string
          _status: string
          _tracking_id: string
        }
        Returns: Json
      }
      consume_account_backup_code: { Args: { p_hash: string }; Returns: string }
      create_owned_organization: {
        Args: { p_name: string; p_slug: string }
        Returns: string
      }
      has_org_role: {
        Args: {
          _org_id: string
          _roles: Database["public"]["Enums"]["org_role"][]
          _user_id: string
        }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_org_member: {
        Args: { _org_id: string; _user_id: string }
        Returns: boolean
      }
      replace_account_backup_codes: {
        Args: { p_hashes: string[]; p_user: string }
        Returns: undefined
      }
      respond_to_org_invitation: {
        Args: { p_accept: boolean; p_id: string }
        Returns: string
      }
      sync_webhook_retry_schedule: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
    }
    Enums: {
      app_role:
        | "owner"
        | "admin"
        | "manager"
        | "developer"
        | "employee"
        | "guest"
        | "user"
      org_role:
        | "owner"
        | "admin"
        | "manager"
        | "developer"
        | "employee"
        | "guest"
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
      app_role: [
        "owner",
        "admin",
        "manager",
        "developer",
        "employee",
        "guest",
        "user",
      ],
      org_role: ["owner", "admin", "manager", "developer", "employee", "guest"],
    },
  },
} as const
