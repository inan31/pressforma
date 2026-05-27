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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      product_categories: {
        Row: {
          created_at: string | null
          description: string | null
          description_bn: string | null
          header_color: string | null
          icon: string | null
          id: string
          image_url: string | null
          is_active: boolean | null
          name: string
          name_bn: string
          parent_category_id: string | null
          slug: string | null
          sort_order: number | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          description_bn?: string | null
          header_color?: string | null
          icon?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          name: string
          name_bn: string
          parent_category_id?: string | null
          slug?: string | null
          sort_order?: number | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          description_bn?: string | null
          header_color?: string | null
          icon?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          name?: string
          name_bn?: string
          parent_category_id?: string | null
          slug?: string | null
          sort_order?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "product_categories_parent_category_id_fkey"
            columns: ["parent_category_id"]
            isOneToOne: false
            referencedRelation: "product_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      product_features: {
        Row: {
          created_at: string | null
          feature_text: string
          feature_text_bn: string | null
          id: string
          product_id: string | null
          sort_order: number | null
        }
        Insert: {
          created_at?: string | null
          feature_text: string
          feature_text_bn?: string | null
          id?: string
          product_id?: string | null
          sort_order?: number | null
        }
        Update: {
          created_at?: string | null
          feature_text?: string
          feature_text_bn?: string | null
          id?: string
          product_id?: string | null
          sort_order?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "product_features_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_images: {
        Row: {
          alt_text: string | null
          caption: string | null
          created_at: string | null
          id: string
          image_url: string
          is_primary: boolean | null
          product_id: string | null
          sort_order: number | null
        }
        Insert: {
          alt_text?: string | null
          caption?: string | null
          created_at?: string | null
          id?: string
          image_url: string
          is_primary?: boolean | null
          product_id?: string | null
          sort_order?: number | null
        }
        Update: {
          alt_text?: string | null
          caption?: string | null
          created_at?: string | null
          id?: string
          image_url?: string
          is_primary?: boolean | null
          product_id?: string | null
          sort_order?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "product_images_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_internal_notes: {
        Row: {
          content: string | null
          created_at: string | null
          id: string
          product_id: string
          updated_at: string | null
          updated_by: string | null
        }
        Insert: {
          content?: string | null
          created_at?: string | null
          id?: string
          product_id: string
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          content?: string | null
          created_at?: string | null
          id?: string
          product_id?: string
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "product_internal_notes_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_media_attachments: {
        Row: {
          attachment_type: string
          created_at: string
          file_size: number | null
          id: string
          label: string | null
          media_id: string
          media_type: string
          sort_order: number
          url: string
        }
        Insert: {
          attachment_type: string
          created_at?: string
          file_size?: number | null
          id?: string
          label?: string | null
          media_id: string
          media_type: string
          sort_order?: number
          url: string
        }
        Update: {
          attachment_type?: string
          created_at?: string
          file_size?: number | null
          id?: string
          label?: string | null
          media_id?: string
          media_type?: string
          sort_order?: number
          url?: string
        }
        Relationships: []
      }
      product_options: {
        Row: {
          created_at: string | null
          id: string
          option_group: string
          option_group_en: string | null
          option_value: string
          option_value_bn: string | null
          product_id: string | null
          sort_order: number | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          option_group: string
          option_group_en?: string | null
          option_value: string
          option_value_bn?: string | null
          product_id?: string | null
          sort_order?: number | null
        }
        Update: {
          created_at?: string | null
          id?: string
          option_group?: string
          option_group_en?: string | null
          option_value?: string
          option_value_bn?: string | null
          product_id?: string | null
          sort_order?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "product_options_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_sections: {
        Row: {
          blocks: Json | null
          created_at: string | null
          id: string
          product_id: string | null
          section_type: string
          sort_order: number | null
          updated_at: string | null
        }
        Insert: {
          blocks?: Json | null
          created_at?: string | null
          id?: string
          product_id?: string | null
          section_type: string
          sort_order?: number | null
          updated_at?: string | null
        }
        Update: {
          blocks?: Json | null
          created_at?: string | null
          id?: string
          product_id?: string | null
          section_type?: string
          sort_order?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "product_sections_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_source_files: {
        Row: {
          created_at: string | null
          file_size: number | null
          file_type: string
          id: string
          label: string | null
          product_id: string
          sort_order: number | null
          storage_type: string
          url: string
        }
        Insert: {
          created_at?: string | null
          file_size?: number | null
          file_type?: string
          id?: string
          label?: string | null
          product_id: string
          sort_order?: number | null
          storage_type?: string
          url: string
        }
        Update: {
          created_at?: string | null
          file_size?: number | null
          file_type?: string
          id?: string
          label?: string | null
          product_id?: string
          sort_order?: number | null
          storage_type?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_source_files_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_specifications: {
        Row: {
          created_at: string | null
          id: string
          product_id: string | null
          sort_order: number | null
          spec_name: string
          spec_name_bn: string | null
          spec_value: string
          spec_value_bn: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          product_id?: string | null
          sort_order?: number | null
          spec_name: string
          spec_name_bn?: string | null
          spec_value: string
          spec_value_bn?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          product_id?: string | null
          sort_order?: number | null
          spec_name?: string
          spec_name_bn?: string | null
          spec_value?: string
          spec_value_bn?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "product_specifications_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_videos: {
        Row: {
          caption: string | null
          created_at: string | null
          id: string
          product_id: string
          sort_order: number | null
          url: string
          video_type: string
        }
        Insert: {
          caption?: string | null
          created_at?: string | null
          id?: string
          product_id: string
          sort_order?: number | null
          url: string
          video_type?: string
        }
        Update: {
          caption?: string | null
          created_at?: string | null
          id?: string
          product_id?: string
          sort_order?: number | null
          url?: string
          video_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_videos_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_voices: {
        Row: {
          caption: string | null
          created_at: string
          duration_seconds: number | null
          file_size: number | null
          id: string
          mime_type: string | null
          product_id: string
          sort_order: number | null
          url: string
        }
        Insert: {
          caption?: string | null
          created_at?: string
          duration_seconds?: number | null
          file_size?: number | null
          id?: string
          mime_type?: string | null
          product_id: string
          sort_order?: number | null
          url: string
        }
        Update: {
          caption?: string | null
          created_at?: string
          duration_seconds?: number | null
          file_size?: number | null
          id?: string
          mime_type?: string | null
          product_id?: string
          sort_order?: number | null
          url?: string
        }
        Relationships: []
      }
      products: {
        Row: {
          category_id: string | null
          created_at: string | null
          delivery_info: string | null
          delivery_info_bn: string | null
          id: string
          is_active: boolean | null
          is_featured: boolean | null
          is_new: boolean | null
          moq: string | null
          moq_bn: string | null
          name: string
          name_bn: string
          price_text: string | null
          sku: string | null
          slug: string | null
          sort_order: number | null
          tags: string | null
          tags_bn: string | null
          unit: string | null
          updated_at: string | null
        }
        Insert: {
          category_id?: string | null
          created_at?: string | null
          delivery_info?: string | null
          delivery_info_bn?: string | null
          id?: string
          is_active?: boolean | null
          is_featured?: boolean | null
          is_new?: boolean | null
          moq?: string | null
          moq_bn?: string | null
          name: string
          name_bn: string
          price_text?: string | null
          sku?: string | null
          slug?: string | null
          sort_order?: number | null
          tags?: string | null
          tags_bn?: string | null
          unit?: string | null
          updated_at?: string | null
        }
        Update: {
          category_id?: string | null
          created_at?: string | null
          delivery_info?: string | null
          delivery_info_bn?: string | null
          id?: string
          is_active?: boolean | null
          is_featured?: boolean | null
          is_new?: boolean | null
          moq?: string | null
          moq_bn?: string | null
          name?: string
          name_bn?: string
          price_text?: string | null
          sku?: string | null
          slug?: string | null
          sort_order?: number | null
          tags?: string | null
          tags_bn?: string | null
          unit?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "product_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string | null
          email: string | null
          full_name: string | null
          id: string
          updated_at: string | null
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string | null
          email?: string | null
          full_name?: string | null
          id: string
          updated_at?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string | null
          email?: string | null
          full_name?: string | null
          id?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      quick_media_groups: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          sort_order: number
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      quick_media_items: {
        Row: {
          caption: string | null
          created_at: string
          file_size: number | null
          group_id: string
          id: string
          mime_type: string | null
          sort_order: number
          storage_path: string | null
          type: string
          url: string
        }
        Insert: {
          caption?: string | null
          created_at?: string
          file_size?: number | null
          group_id: string
          id?: string
          mime_type?: string | null
          sort_order?: number
          storage_path?: string | null
          type?: string
          url: string
        }
        Update: {
          caption?: string | null
          created_at?: string
          file_size?: number | null
          group_id?: string
          id?: string
          mime_type?: string | null
          sort_order?: number
          storage_path?: string | null
          type?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "quick_media_items_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "quick_media_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      quick_snippets: {
        Row: {
          category: string | null
          content: string
          created_at: string
          id: string
          is_active: boolean
          sort_order: number
          title: string
          updated_at: string
        }
        Insert: {
          category?: string | null
          content?: string
          created_at?: string
          id?: string
          is_active?: boolean
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          category?: string | null
          content?: string
          created_at?: string
          id?: string
          is_active?: boolean
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          created_at: string | null
          id: string
          key: string
          updated_at: string | null
          value: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          key: string
          updated_at?: string | null
          value?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          key?: string
          updated_at?: string | null
          value?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      vendor_entries: {
        Row: {
          created_at: string
          description: string | null
          id: string
          product_id: string
          updated_at: string
          vendor_name: string | null
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          product_id: string
          updated_at?: string
          vendor_name?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          product_id?: string
          updated_at?: string
          vendor_name?: string | null
        }
        Relationships: []
      }
      vendor_notes: {
        Row: {
          content: string | null
          created_at: string
          id: string
          updated_at: string
          vendor_entry_id: string
        }
        Insert: {
          content?: string | null
          created_at?: string
          id?: string
          updated_at?: string
          vendor_entry_id: string
        }
        Update: {
          content?: string | null
          created_at?: string
          id?: string
          updated_at?: string
          vendor_entry_id?: string
        }
        Relationships: []
      }
      vendor_quote_images: {
        Row: {
          caption: string | null
          created_at: string
          id: string
          screenshot_url: string
          sort_order: number | null
          vendor_entry_id: string
        }
        Insert: {
          caption?: string | null
          created_at?: string
          id?: string
          screenshot_url: string
          sort_order?: number | null
          vendor_entry_id: string
        }
        Update: {
          caption?: string | null
          created_at?: string
          id?: string
          screenshot_url?: string
          sort_order?: number | null
          vendor_entry_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vendor_quote_images_vendor_entry_id_fkey"
            columns: ["vendor_entry_id"]
            isOneToOne: false
            referencedRelation: "vendor_entries"
            referencedColumns: ["id"]
          },
        ]
      }
      vendor_quote_videos: {
        Row: {
          caption: string | null
          created_at: string
          id: string
          sort_order: number | null
          url: string
          vendor_entry_id: string
          video_type: string
        }
        Insert: {
          caption?: string | null
          created_at?: string
          id?: string
          sort_order?: number | null
          url: string
          vendor_entry_id: string
          video_type?: string
        }
        Update: {
          caption?: string | null
          created_at?: string
          id?: string
          sort_order?: number | null
          url?: string
          vendor_entry_id?: string
          video_type?: string
        }
        Relationships: []
      }
      vendor_voices: {
        Row: {
          caption: string | null
          created_at: string
          duration_seconds: number | null
          file_size: number | null
          id: string
          mime_type: string | null
          sort_order: number | null
          url: string
          vendor_entry_id: string
        }
        Insert: {
          caption?: string | null
          created_at?: string
          duration_seconds?: number | null
          file_size?: number | null
          id?: string
          mime_type?: string | null
          sort_order?: number | null
          url: string
          vendor_entry_id: string
        }
        Update: {
          caption?: string | null
          created_at?: string
          duration_seconds?: number | null
          file_size?: number | null
          id?: string
          mime_type?: string | null
          sort_order?: number | null
          url?: string
          vendor_entry_id?: string
        }
        Relationships: []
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
      app_role: "admin" | "moderator" | "user" | "staff"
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
      app_role: ["admin", "moderator", "user", "staff"],
    },
  },
} as const
