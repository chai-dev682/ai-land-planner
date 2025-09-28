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
    PostgrestVersion: "12.2.12 (cd3cf9e)"
  }
  public: {
    Tables: {
      generated_layouts: {
        Row: {
          analysis_data: Json | null
          approved_at: string | null
          approved_by: string | null
          average_lot_size: number | null
          buildable_area: number | null
          cad_file_url: string | null
          created_at: string | null
          density: number | null
          discount_amount: number | null
          efficiency_score: number | null
          id: string
          is_approved: boolean | null
          layout_description: string | null
          layout_geometry: Json | null
          layout_name: string | null
          layout_tier: string | null
          open_space_area: number | null
          optimization_parameters: Json | null
          original_amount: number | null
          parent_layout_id: string | null
          payment_amount: number | null
          payment_completed_at: string | null
          payment_status: string | null
          pdf_export_url: string | null
          project_id: string
          promo_code_applied: string | null
          promo_code_id: string | null
          rejection_reason: string | null
          road_area: number | null
          status: Database["public"]["Enums"]["layout_status"] | null
          stripe_session_id: string | null
          svg_export_url: string | null
          total_area: number | null
          total_lots: number | null
          updated_at: string | null
          user_id: string
          version: number | null
          zoning_parameters_id: string | null
        }
        Insert: {
          analysis_data?: Json | null
          approved_at?: string | null
          approved_by?: string | null
          average_lot_size?: number | null
          buildable_area?: number | null
          cad_file_url?: string | null
          created_at?: string | null
          density?: number | null
          discount_amount?: number | null
          efficiency_score?: number | null
          id?: string
          is_approved?: boolean | null
          layout_description?: string | null
          layout_geometry?: Json | null
          layout_name?: string | null
          layout_tier?: string | null
          open_space_area?: number | null
          optimization_parameters?: Json | null
          original_amount?: number | null
          parent_layout_id?: string | null
          payment_amount?: number | null
          payment_completed_at?: string | null
          payment_status?: string | null
          pdf_export_url?: string | null
          project_id: string
          promo_code_applied?: string | null
          promo_code_id?: string | null
          rejection_reason?: string | null
          road_area?: number | null
          status?: Database["public"]["Enums"]["layout_status"] | null
          stripe_session_id?: string | null
          svg_export_url?: string | null
          total_area?: number | null
          total_lots?: number | null
          updated_at?: string | null
          user_id: string
          version?: number | null
          zoning_parameters_id?: string | null
        }
        Update: {
          analysis_data?: Json | null
          approved_at?: string | null
          approved_by?: string | null
          average_lot_size?: number | null
          buildable_area?: number | null
          cad_file_url?: string | null
          created_at?: string | null
          density?: number | null
          discount_amount?: number | null
          efficiency_score?: number | null
          id?: string
          is_approved?: boolean | null
          layout_description?: string | null
          layout_geometry?: Json | null
          layout_name?: string | null
          layout_tier?: string | null
          open_space_area?: number | null
          optimization_parameters?: Json | null
          original_amount?: number | null
          parent_layout_id?: string | null
          payment_amount?: number | null
          payment_completed_at?: string | null
          payment_status?: string | null
          pdf_export_url?: string | null
          project_id?: string
          promo_code_applied?: string | null
          promo_code_id?: string | null
          rejection_reason?: string | null
          road_area?: number | null
          status?: Database["public"]["Enums"]["layout_status"] | null
          stripe_session_id?: string | null
          svg_export_url?: string | null
          total_area?: number | null
          total_lots?: number | null
          updated_at?: string | null
          user_id?: string
          version?: number | null
          zoning_parameters_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "generated_layouts_parent_layout_id_fkey"
            columns: ["parent_layout_id"]
            isOneToOne: false
            referencedRelation: "generated_layouts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "generated_layouts_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "generated_layouts_zoning_parameters_id_fkey"
            columns: ["zoning_parameters_id"]
            isOneToOne: false
            referencedRelation: "zoning_parameters"
            referencedColumns: ["id"]
          },
        ]
      }
      layout_comments: {
        Row: {
          content: string
          created_at: string | null
          id: string
          is_resolved: boolean | null
          layout_id: string
          parent_comment_id: string | null
          position_x: number | null
          position_y: number | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string | null
          id?: string
          is_resolved?: boolean | null
          layout_id: string
          parent_comment_id?: string | null
          position_x?: number | null
          position_y?: number | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string | null
          id?: string
          is_resolved?: boolean | null
          layout_id?: string
          parent_comment_id?: string | null
          position_x?: number | null
          position_y?: number | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "layout_comments_layout_id_fkey"
            columns: ["layout_id"]
            isOneToOne: false
            referencedRelation: "generated_layouts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "layout_comments_parent_comment_id_fkey"
            columns: ["parent_comment_id"]
            isOneToOne: false
            referencedRelation: "layout_comments"
            referencedColumns: ["id"]
          },
        ]
      }
      layout_versions: {
        Row: {
          buildable_area: number | null
          created_at: string
          efficiency_score: number | null
          id: string
          is_favorite: boolean | null
          is_primary: boolean | null
          layout_data: Json
          layout_engine: string
          notes: string | null
          project_id: string
          total_lots: number | null
          total_road_length: number | null
          updated_at: string
          user_id: string
          version_name: string | null
          version_number: number
          zoning_parameters_id: string | null
        }
        Insert: {
          buildable_area?: number | null
          created_at?: string
          efficiency_score?: number | null
          id?: string
          is_favorite?: boolean | null
          is_primary?: boolean | null
          layout_data: Json
          layout_engine?: string
          notes?: string | null
          project_id: string
          total_lots?: number | null
          total_road_length?: number | null
          updated_at?: string
          user_id: string
          version_name?: string | null
          version_number: number
          zoning_parameters_id?: string | null
        }
        Update: {
          buildable_area?: number | null
          created_at?: string
          efficiency_score?: number | null
          id?: string
          is_favorite?: boolean | null
          is_primary?: boolean | null
          layout_data?: Json
          layout_engine?: string
          notes?: string | null
          project_id?: string
          total_lots?: number | null
          total_road_length?: number | null
          updated_at?: string
          user_id?: string
          version_name?: string | null
          version_number?: number
          zoning_parameters_id?: string | null
        }
        Relationships: []
      }
      pricing_tiers: {
        Row: {
          created_at: string
          currency: string
          description: string | null
          display_name: string
          features: Json | null
          id: string
          is_active: boolean
          price_cents: number
          tier_name: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          currency?: string
          description?: string | null
          display_name: string
          features?: Json | null
          id?: string
          is_active?: boolean
          price_cents: number
          tier_name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          currency?: string
          description?: string | null
          display_name?: string
          features?: Json | null
          id?: string
          is_active?: boolean
          price_cents?: number
          tier_name?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          company_name: string | null
          created_at: string
          full_name: string | null
          id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          company_name?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          company_name?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      project_files: {
        Row: {
          created_at: string | null
          description: string | null
          file_name: string
          file_size: number | null
          file_type: Database["public"]["Enums"]["file_type"]
          file_url: string
          id: string
          is_primary: boolean | null
          metadata: Json | null
          mime_type: string | null
          project_id: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          file_name: string
          file_size?: number | null
          file_type: Database["public"]["Enums"]["file_type"]
          file_url: string
          id?: string
          is_primary?: boolean | null
          metadata?: Json | null
          mime_type?: string | null
          project_id: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          description?: string | null
          file_name?: string
          file_size?: number | null
          file_type?: Database["public"]["Enums"]["file_type"]
          file_url?: string
          id?: string
          is_primary?: boolean | null
          metadata?: Json | null
          mime_type?: string | null
          project_id?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_files_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          assigned_planner_id: string | null
          client_id: string | null
          created_at: string
          description: string | null
          id: string
          layout_data: Json | null
          name: string
          status: Database["public"]["Enums"]["project_status"] | null
          survey_file_name: string | null
          survey_file_url: string | null
          updated_at: string
          user_id: string
          zoning_requirements: Json | null
        }
        Insert: {
          assigned_planner_id?: string | null
          client_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          layout_data?: Json | null
          name: string
          status?: Database["public"]["Enums"]["project_status"] | null
          survey_file_name?: string | null
          survey_file_url?: string | null
          updated_at?: string
          user_id: string
          zoning_requirements?: Json | null
        }
        Update: {
          assigned_planner_id?: string | null
          client_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          layout_data?: Json | null
          name?: string
          status?: Database["public"]["Enums"]["project_status"] | null
          survey_file_name?: string | null
          survey_file_url?: string | null
          updated_at?: string
          user_id?: string
          zoning_requirements?: Json | null
        }
        Relationships: []
      }
      site_analysis: {
        Row: {
          ai_recommendations: string | null
          created_at: string
          development_zones: string | null
          environmental_constraints: string | null
          id: string
          natural_features: string | null
          project_id: string
          road_access: string | null
          updated_at: string
          user_id: string
          user_notes: string | null
        }
        Insert: {
          ai_recommendations?: string | null
          created_at?: string
          development_zones?: string | null
          environmental_constraints?: string | null
          id?: string
          natural_features?: string | null
          project_id: string
          road_access?: string | null
          updated_at?: string
          user_id: string
          user_notes?: string | null
        }
        Update: {
          ai_recommendations?: string | null
          created_at?: string
          development_zones?: string | null
          environmental_constraints?: string | null
          id?: string
          natural_features?: string | null
          project_id?: string
          road_access?: string | null
          updated_at?: string
          user_id?: string
          user_notes?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          assigned_at: string | null
          assigned_by: string | null
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          assigned_at?: string | null
          assigned_by?: string | null
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          assigned_at?: string | null
          assigned_by?: string | null
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      zoning_parameters: {
        Row: {
          additional_requirements: Json | null
          approved_at: string | null
          approved_by: string | null
          corner_side_setback: number | null
          created_at: string | null
          front_setback: number | null
          id: string
          is_approved: boolean | null
          layout_engine: string | null
          layout_goal: string | null
          maximum_building_height: number | null
          maximum_density: number | null
          maximum_lot_coverage: number | null
          maximum_stories: number | null
          minimum_floor_area: number | null
          minimum_lot_depth: number | null
          minimum_lot_size: number | null
          minimum_lot_width: number | null
          minimum_open_space: number | null
          parking_spaces_per_unit: number | null
          project_id: string
          rear_setback: number | null
          road_width: number | null
          side_setback: number | null
          sidewalk_width: number | null
          updated_at: string | null
          user_id: string
          utility_easement_width: number | null
          version: number | null
          zoning_district: string | null
          zoning_type: string | null
        }
        Insert: {
          additional_requirements?: Json | null
          approved_at?: string | null
          approved_by?: string | null
          corner_side_setback?: number | null
          created_at?: string | null
          front_setback?: number | null
          id?: string
          is_approved?: boolean | null
          layout_engine?: string | null
          layout_goal?: string | null
          maximum_building_height?: number | null
          maximum_density?: number | null
          maximum_lot_coverage?: number | null
          maximum_stories?: number | null
          minimum_floor_area?: number | null
          minimum_lot_depth?: number | null
          minimum_lot_size?: number | null
          minimum_lot_width?: number | null
          minimum_open_space?: number | null
          parking_spaces_per_unit?: number | null
          project_id: string
          rear_setback?: number | null
          road_width?: number | null
          side_setback?: number | null
          sidewalk_width?: number | null
          updated_at?: string | null
          user_id: string
          utility_easement_width?: number | null
          version?: number | null
          zoning_district?: string | null
          zoning_type?: string | null
        }
        Update: {
          additional_requirements?: Json | null
          approved_at?: string | null
          approved_by?: string | null
          corner_side_setback?: number | null
          created_at?: string | null
          front_setback?: number | null
          id?: string
          is_approved?: boolean | null
          layout_engine?: string | null
          layout_goal?: string | null
          maximum_building_height?: number | null
          maximum_density?: number | null
          maximum_lot_coverage?: number | null
          maximum_stories?: number | null
          minimum_floor_area?: number | null
          minimum_lot_depth?: number | null
          minimum_lot_size?: number | null
          minimum_lot_width?: number | null
          minimum_open_space?: number | null
          parking_spaces_per_unit?: number | null
          project_id?: string
          rear_setback?: number | null
          road_width?: number | null
          side_setback?: number | null
          sidewalk_width?: number | null
          updated_at?: string | null
          user_id?: string
          utility_easement_width?: number | null
          version?: number | null
          zoning_district?: string | null
          zoning_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "zoning_parameters_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "planner" | "client" | "viewer"
      file_type: "survey" | "drawing" | "photo" | "document" | "cad"
      layout_status: "generated" | "modified" | "approved" | "rejected"
      project_status:
        | "draft"
        | "in_progress"
        | "under_review"
        | "approved"
        | "completed"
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
  public: {
    Enums: {
      app_role: ["admin", "planner", "client", "viewer"],
      file_type: ["survey", "drawing", "photo", "document", "cad"],
      layout_status: ["generated", "modified", "approved", "rejected"],
      project_status: [
        "draft",
        "in_progress",
        "under_review",
        "approved",
        "completed",
      ],
    },
  },
} as const
