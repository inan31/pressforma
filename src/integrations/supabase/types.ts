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
      blog_posts: {
        Row: {
          author_name: string | null
          category: string | null
          content: string | null
          content_bn: string | null
          created_at: string | null
          excerpt_bn: string | null
          featured_image: string | null
          hub_id: string | null
          hub_ids: string[] | null
          id: string
          is_featured: boolean | null
          is_popular: boolean | null
          is_published: boolean | null
          meta_description: string | null
          meta_keywords: string | null
          meta_title: string | null
          published_at: string | null
          show_in_recent: boolean | null
          slug: string
          sort_order: number | null
          title: string
          title_bn: string
          updated_at: string | null
        }
        Insert: {
          author_name?: string | null
          category?: string | null
          content?: string | null
          content_bn?: string | null
          created_at?: string | null
          excerpt_bn?: string | null
          featured_image?: string | null
          hub_id?: string | null
          hub_ids?: string[] | null
          id?: string
          is_featured?: boolean | null
          is_popular?: boolean | null
          is_published?: boolean | null
          meta_description?: string | null
          meta_keywords?: string | null
          meta_title?: string | null
          published_at?: string | null
          show_in_recent?: boolean | null
          slug: string
          sort_order?: number | null
          title: string
          title_bn: string
          updated_at?: string | null
        }
        Update: {
          author_name?: string | null
          category?: string | null
          content?: string | null
          content_bn?: string | null
          created_at?: string | null
          excerpt_bn?: string | null
          featured_image?: string | null
          hub_id?: string | null
          hub_ids?: string[] | null
          id?: string
          is_featured?: boolean | null
          is_popular?: boolean | null
          is_published?: boolean | null
          meta_description?: string | null
          meta_keywords?: string | null
          meta_title?: string | null
          published_at?: string | null
          show_in_recent?: boolean | null
          slug?: string
          sort_order?: number | null
          title?: string
          title_bn?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      client_logos: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          is_active: boolean | null
          logo_url: string
          name: string
          sort_order: number | null
          website_url: string | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          logo_url: string
          name: string
          sort_order?: number | null
          website_url?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          logo_url?: string
          name?: string
          sort_order?: number | null
          website_url?: string | null
        }
        Relationships: []
      }
      customer_reviews: {
        Row: {
          created_at: string | null
          id: string
          is_active: boolean | null
          is_featured: boolean | null
          rating: number | null
          review_text: string
          reviewer_designation: string | null
          reviewer_image: string | null
          reviewer_name: string
          sort_order: number | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          is_featured?: boolean | null
          rating?: number | null
          review_text: string
          reviewer_designation?: string | null
          reviewer_image?: string | null
          reviewer_name: string
          sort_order?: number | null
        }
        Update: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          is_featured?: boolean | null
          rating?: number | null
          review_text?: string
          reviewer_designation?: string | null
          reviewer_image?: string | null
          reviewer_name?: string
          sort_order?: number | null
        }
        Relationships: []
      }
      customer_showcases: {
        Row: {
          caption: string | null
          category: string | null
          company_name: string
          created_at: string | null
          id: string
          image_url: string
          is_active: boolean | null
          sort_order: number | null
        }
        Insert: {
          caption?: string | null
          category?: string | null
          company_name: string
          created_at?: string | null
          id?: string
          image_url: string
          is_active?: boolean | null
          sort_order?: number | null
        }
        Update: {
          caption?: string | null
          category?: string | null
          company_name?: string
          created_at?: string | null
          id?: string
          image_url?: string
          is_active?: boolean | null
          sort_order?: number | null
        }
        Relationships: []
      }
      faq_videos: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          sort_order: number
          title: string
          youtube_url: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          sort_order?: number
          title: string
          youtube_url: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          sort_order?: number
          title?: string
          youtube_url?: string
        }
        Relationships: []
      }
      faqs: {
        Row: {
          answer: string
          created_at: string
          id: string
          is_active: boolean
          question: string
          sort_order: number
        }
        Insert: {
          answer: string
          created_at?: string
          id?: string
          is_active?: boolean
          question: string
          sort_order?: number
        }
        Update: {
          answer?: string
          created_at?: string
          id?: string
          is_active?: boolean
          question?: string
          sort_order?: number
        }
        Relationships: []
      }
      featured_slides: {
        Row: {
          category: string
          category_color: string | null
          created_at: string | null
          gradient: string | null
          id: string
          sort_order: number | null
          title: string
        }
        Insert: {
          category: string
          category_color?: string | null
          created_at?: string | null
          gradient?: string | null
          id?: string
          sort_order?: number | null
          title: string
        }
        Update: {
          category?: string
          category_color?: string | null
          created_at?: string | null
          gradient?: string | null
          id?: string
          sort_order?: number | null
          title?: string
        }
        Relationships: []
      }
      hubs: {
        Row: {
          color: string | null
          created_at: string | null
          description: string | null
          icon: string | null
          id: string
          is_active: boolean | null
          slug: string | null
          sort_order: number | null
          title: string
          title_bn: string
          updated_at: string | null
        }
        Insert: {
          color?: string | null
          created_at?: string | null
          description?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean | null
          slug?: string | null
          sort_order?: number | null
          title: string
          title_bn: string
          updated_at?: string | null
        }
        Update: {
          color?: string | null
          created_at?: string | null
          description?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean | null
          slug?: string | null
          sort_order?: number | null
          title?: string
          title_bn?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      news_ticker: {
        Row: {
          created_at: string | null
          headline: string
          id: string
          is_active: boolean | null
          link: string | null
          sort_order: number | null
        }
        Insert: {
          created_at?: string | null
          headline: string
          id?: string
          is_active?: boolean | null
          link?: string | null
          sort_order?: number | null
        }
        Update: {
          created_at?: string | null
          headline?: string
          id?: string
          is_active?: boolean | null
          link?: string | null
          sort_order?: number | null
        }
        Relationships: []
      }
      page_seo: {
        Row: {
          canonical_url: string | null
          created_at: string | null
          id: string
          meta_description: string | null
          meta_keywords: string | null
          meta_title: string | null
          og_description: string | null
          og_image: string | null
          og_image_alt: string | null
          og_title: string | null
          page_key: string
          page_name: string
          updated_at: string | null
        }
        Insert: {
          canonical_url?: string | null
          created_at?: string | null
          id?: string
          meta_description?: string | null
          meta_keywords?: string | null
          meta_title?: string | null
          og_description?: string | null
          og_image?: string | null
          og_image_alt?: string | null
          og_title?: string | null
          page_key: string
          page_name: string
          updated_at?: string | null
        }
        Update: {
          canonical_url?: string | null
          created_at?: string | null
          id?: string
          meta_description?: string | null
          meta_keywords?: string | null
          meta_title?: string | null
          og_description?: string | null
          og_image?: string | null
          og_image_alt?: string | null
          og_title?: string | null
          page_key?: string
          page_name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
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
          meta_description: string | null
          meta_keywords: string | null
          meta_title: string | null
          name: string
          name_bn: string
          og_image: string | null
          parent_category_id: string | null
          seo_content: string | null
          seo_content_bn: string | null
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
          meta_description?: string | null
          meta_keywords?: string | null
          meta_title?: string | null
          name: string
          name_bn: string
          og_image?: string | null
          parent_category_id?: string | null
          seo_content?: string | null
          seo_content_bn?: string | null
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
          meta_description?: string | null
          meta_keywords?: string | null
          meta_title?: string | null
          name?: string
          name_bn?: string
          og_image?: string | null
          parent_category_id?: string | null
          seo_content?: string | null
          seo_content_bn?: string | null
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
          created_at: string | null
          id: string
          image_url: string
          is_primary: boolean | null
          product_id: string | null
          sort_order: number | null
        }
        Insert: {
          alt_text?: string | null
          created_at?: string | null
          id?: string
          image_url: string
          is_primary?: boolean | null
          product_id?: string | null
          sort_order?: number | null
        }
        Update: {
          alt_text?: string | null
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
      product_reviews: {
        Row: {
          created_at: string
          id: string
          is_approved: boolean
          product_id: string | null
          rating: number
          review_images: string[] | null
          review_text: string
          reviewer_email: string | null
          reviewer_name: string
          reviewer_phone: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          is_approved?: boolean
          product_id?: string | null
          rating?: number
          review_images?: string[] | null
          review_text: string
          reviewer_email?: string | null
          reviewer_name: string
          reviewer_phone?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          is_approved?: boolean
          product_id?: string | null
          rating?: number
          review_images?: string[] | null
          review_text?: string
          reviewer_email?: string | null
          reviewer_name?: string
          reviewer_phone?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "product_reviews_product_id_fkey"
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
      products: {
        Row: {
          category_id: string | null
          created_at: string | null
          delivery_info: string | null
          delivery_info_bn: string | null
          description: string | null
          description_bn: string | null
          discount_percentage: number | null
          id: string
          is_active: boolean | null
          is_featured: boolean | null
          is_featured_slide: boolean | null
          is_new: boolean | null
          is_popular: boolean | null
          meta_description: string | null
          meta_keywords: string | null
          meta_title: string | null
          moq: string | null
          moq_bn: string | null
          name: string
          name_bn: string
          og_image: string | null
          original_price_text: string | null
          price_range_max: number | null
          price_range_min: number | null
          price_text: string | null
          price_unit_text: string | null
          short_description: string | null
          short_description_bn: string | null
          sku: string | null
          slug: string | null
          sort_order: number | null
          tags: string | null
          tags_bn: string | null
          unit: string | null
          updated_at: string | null
          whatsapp_message_template: string | null
        }
        Insert: {
          category_id?: string | null
          created_at?: string | null
          delivery_info?: string | null
          delivery_info_bn?: string | null
          description?: string | null
          description_bn?: string | null
          discount_percentage?: number | null
          id?: string
          is_active?: boolean | null
          is_featured?: boolean | null
          is_featured_slide?: boolean | null
          is_new?: boolean | null
          is_popular?: boolean | null
          meta_description?: string | null
          meta_keywords?: string | null
          meta_title?: string | null
          moq?: string | null
          moq_bn?: string | null
          name: string
          name_bn: string
          og_image?: string | null
          original_price_text?: string | null
          price_range_max?: number | null
          price_range_min?: number | null
          price_text?: string | null
          price_unit_text?: string | null
          short_description?: string | null
          short_description_bn?: string | null
          sku?: string | null
          slug?: string | null
          sort_order?: number | null
          tags?: string | null
          tags_bn?: string | null
          unit?: string | null
          updated_at?: string | null
          whatsapp_message_template?: string | null
        }
        Update: {
          category_id?: string | null
          created_at?: string | null
          delivery_info?: string | null
          delivery_info_bn?: string | null
          description?: string | null
          description_bn?: string | null
          discount_percentage?: number | null
          id?: string
          is_active?: boolean | null
          is_featured?: boolean | null
          is_featured_slide?: boolean | null
          is_new?: boolean | null
          is_popular?: boolean | null
          meta_description?: string | null
          meta_keywords?: string | null
          meta_title?: string | null
          moq?: string | null
          moq_bn?: string | null
          name?: string
          name_bn?: string
          og_image?: string | null
          original_price_text?: string | null
          price_range_max?: number | null
          price_range_min?: number | null
          price_text?: string | null
          price_unit_text?: string | null
          short_description?: string | null
          short_description_bn?: string | null
          sku?: string | null
          slug?: string | null
          sort_order?: number | null
          tags?: string | null
          tags_bn?: string | null
          unit?: string | null
          updated_at?: string | null
          whatsapp_message_template?: string | null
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
      promo_banners: {
        Row: {
          created_at: string | null
          gradient: string | null
          icon_name: string | null
          id: string
          image_url: string | null
          is_active: boolean | null
          link: string | null
          mobile_image_url: string | null
          sort_order: number | null
          subtitle: string | null
          title: string
        }
        Insert: {
          created_at?: string | null
          gradient?: string | null
          icon_name?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          link?: string | null
          mobile_image_url?: string | null
          sort_order?: number | null
          subtitle?: string | null
          title: string
        }
        Update: {
          created_at?: string | null
          gradient?: string | null
          icon_name?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          link?: string | null
          mobile_image_url?: string | null
          sort_order?: number | null
          subtitle?: string | null
          title?: string
        }
        Relationships: []
      }
      quotation_requests: {
        Row: {
          created_at: string
          description: string | null
          email: string
          file_url: string | null
          id: string
          name: string
          phone: string
          product_id: string | null
          product_name: string | null
          quantity: string | null
          status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          email: string
          file_url?: string | null
          id?: string
          name: string
          phone: string
          product_id?: string | null
          product_name?: string | null
          quantity?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          email?: string
          file_url?: string | null
          id?: string
          name?: string
          phone?: string
          product_id?: string | null
          product_name?: string | null
          quantity?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "quotation_requests_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_approved_reviews: {
        Args: { p_product_id: string }
        Returns: {
          created_at: string
          id: string
          product_id: string
          rating: number
          review_images: string[]
          review_text: string
          reviewer_name: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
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
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
