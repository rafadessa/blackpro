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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      jose_clients: {
        Row: {
          app: string
          created_at: string
          id: string
          name: string
          phone: string
          status: string
          user_id: string
        }
        Insert: {
          app?: string
          created_at?: string
          id?: string
          name: string
          phone?: string
          status?: string
          user_id: string
        }
        Update: {
          app?: string
          created_at?: string
          id?: string
          name?: string
          phone?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      jose_conversations: {
        Row: {
          ai_paused: boolean
          channel: string
          id: string
          name: string
          preview: string
          stage: string
          updated_at: string
          user_id: string
        }
        Insert: {
          ai_paused?: boolean
          channel?: string
          id?: string
          name: string
          preview?: string
          stage?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          ai_paused?: boolean
          channel?: string
          id?: string
          name?: string
          preview?: string
          stage?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      jose_messages: {
        Row: {
          body: string
          conversation_id: string
          created_at: string
          id: string
          sender: string
          user_id: string
        }
        Insert: {
          body: string
          conversation_id: string
          created_at?: string
          id?: string
          sender?: string
          user_id: string
        }
        Update: {
          body?: string
          conversation_id?: string
          created_at?: string
          id?: string
          sender?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "jose_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "jose_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      jose_recharges: {
        Row: {
          amount_cents: number
          attempt: number
          created_at: string
          id: string
          live_mode: boolean
          mp_payment_id: string | null
          qr_code: string | null
          qr_image: string | null
          status: string
          user_id: string
        }
        Insert: {
          amount_cents: number
          attempt?: number
          created_at?: string
          id?: string
          live_mode?: boolean
          mp_payment_id?: string | null
          qr_code?: string | null
          qr_image?: string | null
          status?: string
          user_id: string
        }
        Update: {
          amount_cents?: number
          attempt?: number
          created_at?: string
          id?: string
          live_mode?: boolean
          mp_payment_id?: string | null
          qr_code?: string | null
          qr_image?: string | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      jose_settings: {
        Row: {
          created_at: string
          manager: string
          user_id: string
          watch_hub_code: string | null
          whatsapp_status: string
        }
        Insert: {
          created_at?: string
          manager?: string
          user_id: string
          watch_hub_code?: string | null
          whatsapp_status?: string
        }
        Update: {
          created_at?: string
          manager?: string
          user_id?: string
          watch_hub_code?: string | null
          whatsapp_status?: string
        }
        Relationships: []
      }
      jose_wallets: {
        Row: {
          balance_cents: number
          recharged_cents: number
          user_id: string
        }
        Insert: {
          balance_cents?: number
          recharged_cents?: number
          user_id: string
        }
        Update: {
          balance_cents?: number
          recharged_cents?: number
          user_id?: string
        }
        Relationships: []
      }
      maxplayer_connections: {
        Row: {
          token_ciphertext: string
          updated_at: string
          user_id: string
        }
        Insert: {
          token_ciphertext: string
          updated_at?: string
          user_id: string
        }
        Update: {
          token_ciphertext?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      natv_connections: {
        Row: {
          active_clients: number
          credits: number
          key_ciphertext: string
          natv_reseller_id: number | null
          reseller_name: string
          updated_at: string
          user_id: string
        }
        Insert: {
          active_clients?: number
          credits?: number
          key_ciphertext: string
          natv_reseller_id?: number | null
          reseller_name?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          active_clients?: number
          credits?: number
          key_ciphertext?: string
          natv_reseller_id?: number | null
          reseller_name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      reseller_mercadopago_connections: {
        Row: {
          token_ciphertext: string
          updated_at: string
          user_id: string
        }
        Insert: {
          token_ciphertext: string
          updated_at?: string
          user_id: string
        }
        Update: {
          token_ciphertext?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      confirm_jose_recharge: {
        Args: { p_amount: number; p_order: string; p_payment: string }
        Returns: boolean
      }
      reverse_jose_recharge: {
        Args: { p_order: string; p_payment: string }
        Returns: boolean
      }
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
    Enums: {},
  },
} as const
