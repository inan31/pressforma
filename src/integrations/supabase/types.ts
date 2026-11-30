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
      account_access: {
        Row: {
          addon_market: boolean
          app_full: boolean
          hold_reason: string
          plan_scope: string
          started_at: string
          status: string
          subscription_end: string | null
          subscription_start: string | null
          trial_ends_at: string | null
          trial_starts_at: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          addon_market?: boolean
          app_full?: boolean
          hold_reason?: string
          plan_scope?: string
          started_at?: string
          status?: string
          subscription_end?: string | null
          subscription_start?: string | null
          trial_ends_at?: string | null
          trial_starts_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          addon_market?: boolean
          app_full?: boolean
          hold_reason?: string
          plan_scope?: string
          started_at?: string
          status?: string
          subscription_end?: string | null
          subscription_start?: string | null
          trial_ends_at?: string | null
          trial_starts_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      account_support_requests: {
        Row: {
          created_at: string
          id: string
          kind: string
          resolved_at: string | null
          resolved_by: string | null
          status: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          kind?: string
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      admin_audit: {
        Row: {
          action: string
          actor_id: string
          created_at: string
          details: Json
          id: string
          target_id: string | null
        }
        Insert: {
          action: string
          actor_id: string
          created_at?: string
          details?: Json
          id?: string
          target_id?: string | null
        }
        Update: {
          action?: string
          actor_id?: string
          created_at?: string
          details?: Json
          id?: string
          target_id?: string | null
        }
        Relationships: []
      }
      admin_customer_notes: {
        Row: {
          arrears_note: string
          has_arrears: boolean
          note: string
          payment_note: string
          sort_order: number | null
          user_id: string
        }
        Insert: {
          arrears_note?: string
          has_arrears?: boolean
          note?: string
          payment_note?: string
          sort_order?: number | null
          user_id: string
        }
        Update: {
          arrears_note?: string
          has_arrears?: boolean
          note?: string
          payment_note?: string
          sort_order?: number | null
          user_id?: string
        }
        Relationships: []
      }
      admin_member_notes: {
        Row: {
          body: string
          created_at: string
          id: string
          sort_order: number
          updated_at: string
          user_id: string
        }
        Insert: {
          body?: string
          created_at?: string
          id?: string
          sort_order?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          sort_order?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      app_defaults: {
        Row: {
          data: Json
          id: number
          updated_at: string
        }
        Insert: {
          data?: Json
          id?: number
          updated_at?: string
        }
        Update: {
          data?: Json
          id?: number
          updated_at?: string
        }
        Relationships: []
      }
      app_locks: {
        Row: {
          locks: Json
          pin_hash: string
          updated_at: string
          user_id: string
        }
        Insert: {
          locks?: Json
          pin_hash?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          locks?: Json
          pin_hash?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      app_pin_unlocks: {
        Row: {
          area: string
          created_at: string
          expires_at: string
          session_id: string
          user_id: string
        }
        Insert: {
          area: string
          created_at?: string
          expires_at: string
          session_id: string
          user_id: string
        }
        Update: {
          area?: string
          created_at?: string
          expires_at?: string
          session_id?: string
          user_id?: string
        }
        Relationships: []
      }
      book_edits: {
        Row: {
          data: Json
          updated_at: string
          user_id: string
        }
        Insert: {
          data?: Json
          updated_at?: string
          user_id: string
        }
        Update: {
          data?: Json
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      book_edits_en: {
        Row: {
          data: Json
          updated_at: string
          user_id: string
        }
        Insert: {
          data?: Json
          updated_at?: string
          user_id: string
        }
        Update: {
          data?: Json
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      central_presets: {
        Row: {
          data: Json
          kind: string
          updated_at: string
        }
        Insert: {
          data?: Json
          kind: string
          updated_at?: string
        }
        Update: {
          data?: Json
          kind?: string
          updated_at?: string
        }
        Relationships: []
      }
      central_price_history: {
        Row: {
          changed_at: string
          id: string
          item_id: string
          kind: string
          name: string
          new_price: string
          old_price: string
        }
        Insert: {
          changed_at?: string
          id?: string
          item_id: string
          kind: string
          name?: string
          new_price?: string
          old_price?: string
        }
        Update: {
          changed_at?: string
          id?: string
          item_id?: string
          kind?: string
          name?: string
          new_price?: string
          old_price?: string
        }
        Relationships: []
      }
      custom_quotations: {
        Row: {
          client_company: string
          client_name: string
          client_phone: string
          created_at: string
          created_by_email: string | null
          data: Json
          deleted_at: string | null
          grand_total: number
          id: string
          number: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          client_company?: string
          client_name?: string
          client_phone?: string
          created_at?: string
          created_by_email?: string | null
          data?: Json
          deleted_at?: string | null
          grand_total?: number
          id?: string
          number?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          client_company?: string
          client_name?: string
          client_phone?: string
          created_at?: string
          created_by_email?: string | null
          data?: Json
          deleted_at?: string | null
          grand_total?: number
          id?: string
          number?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      digital_jobs: {
        Row: {
          created_at: string
          customer: string
          data: Json
          deleted_at: string | null
          grand_total: number
          id: string
          job_name: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          customer?: string
          data?: Json
          deleted_at?: string | null
          grand_total?: number
          id?: string
          job_name?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          customer?: string
          data?: Json
          deleted_at?: string | null
          grand_total?: number
          id?: string
          job_name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      forced_signouts: {
        Row: {
          at: string
          user_id: string
        }
        Insert: {
          at?: string
          user_id: string
        }
        Update: {
          at?: string
          user_id?: string
        }
        Relationships: []
      }
      gang_layouts: {
        Row: {
          created_at: string
          created_by_email: string | null
          customer: string
          data: Json
          deleted_at: string | null
          grand_total: number
          id: string
          name: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          created_by_email?: string | null
          customer?: string
          data?: Json
          deleted_at?: string | null
          grand_total?: number
          id?: string
          name?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          created_by_email?: string | null
          customer?: string
          data?: Json
          deleted_at?: string | null
          grand_total?: number
          id?: string
          name?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      guest_signups: {
        Row: {
          created_at: string
          id: string
          ip_hash: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          ip_hash: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          ip_hash?: string
          user_id?: string
        }
        Relationships: []
      }
      home_content: {
        Row: {
          body_bn: string
          body_en: string
          created_at: string
          enabled: boolean
          icon: string
          id: string
          image_path: string
          kind: string
          link: string
          mobile_image_path: string
          mode: string
          sort_order: number
          title_bn: string
          title_en: string
        }
        Insert: {
          body_bn?: string
          body_en?: string
          created_at?: string
          enabled?: boolean
          icon?: string
          id?: string
          image_path?: string
          kind: string
          link?: string
          mobile_image_path?: string
          mode?: string
          sort_order?: number
          title_bn?: string
          title_en?: string
        }
        Update: {
          body_bn?: string
          body_en?: string
          created_at?: string
          enabled?: boolean
          icon?: string
          id?: string
          image_path?: string
          kind?: string
          link?: string
          mobile_image_path?: string
          mode?: string
          sort_order?: number
          title_bn?: string
          title_en?: string
        }
        Relationships: []
      }
      intl_signups: {
        Row: {
          address: string
          business: string
          city: string
          country: string
          created_at: string
          device: string
          email: string
          full_name: string
          ip: string
          machines: string
          phone: string
          place: string
          plan: string
          region: string
          status: string
          updated_at: string
          user_id: string
          work_type: string
          zip: string
        }
        Insert: {
          address?: string
          business?: string
          city?: string
          country?: string
          created_at?: string
          device?: string
          email?: string
          full_name?: string
          ip?: string
          machines?: string
          phone?: string
          place?: string
          plan?: string
          region?: string
          status?: string
          updated_at?: string
          user_id: string
          work_type?: string
          zip?: string
        }
        Update: {
          address?: string
          business?: string
          city?: string
          country?: string
          created_at?: string
          device?: string
          email?: string
          full_name?: string
          ip?: string
          machines?: string
          phone?: string
          place?: string
          plan?: string
          region?: string
          status?: string
          updated_at?: string
          user_id?: string
          work_type?: string
          zip?: string
        }
        Relationships: []
      }
      job_quotations: {
        Row: {
          copies: string
          created_at: string
          created_by_email: string | null
          customer: string
          deleted_at: string | null
          grand_total: number
          id: string
          job_name: string
          segments: Json
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          copies?: string
          created_at?: string
          created_by_email?: string | null
          customer?: string
          deleted_at?: string | null
          grand_total?: number
          id?: string
          job_name?: string
          segments?: Json
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          copies?: string
          created_at?: string
          created_by_email?: string | null
          customer?: string
          deleted_at?: string | null
          grand_total?: number
          id?: string
          job_name?: string
          segments?: Json
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      magazine_plans: {
        Row: {
          created_at: string
          created_by_email: string | null
          data: Json
          deleted_at: string | null
          grand_total: number
          id: string
          name: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          created_by_email?: string | null
          data?: Json
          deleted_at?: string | null
          grand_total?: number
          id?: string
          name?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          created_by_email?: string | null
          data?: Json
          deleted_at?: string | null
          grand_total?: number
          id?: string
          name?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      note_folders: {
        Row: {
          created_at: string
          deleted_at: string | null
          group_label: string
          id: string
          sort_order: number
          subtitle: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          deleted_at?: string | null
          group_label?: string
          id?: string
          sort_order?: number
          subtitle?: string
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          group_label?: string
          id?: string
          sort_order?: number
          subtitle?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      note_groups: {
        Row: {
          created_at: string
          id: string
          name: string
          sort_order: number
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          sort_order?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          sort_order?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notes: {
        Row: {
          audio_path: string | null
          body: string
          created_at: string
          deleted_at: string | null
          duration_seconds: number
          folder_id: string
          id: string
          image_path: string | null
          kind: string
          media_type: string
          sort_order: number
          updated_at: string
          user_id: string
        }
        Insert: {
          audio_path?: string | null
          body?: string
          created_at?: string
          deleted_at?: string | null
          duration_seconds?: number
          folder_id: string
          id?: string
          image_path?: string | null
          kind?: string
          media_type?: string
          sort_order?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          audio_path?: string | null
          body?: string
          created_at?: string
          deleted_at?: string | null
          duration_seconds?: number
          folder_id?: string
          id?: string
          image_path?: string | null
          kind?: string
          media_type?: string
          sort_order?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notes_folder_id_fkey"
            columns: ["folder_id"]
            isOneToOne: false
            referencedRelation: "note_folders"
            referencedColumns: ["id"]
          },
        ]
      }
      notice_reads: {
        Row: {
          notice_id: string
          read_at: string
          user_id: string
        }
        Insert: {
          notice_id: string
          read_at?: string
          user_id: string
        }
        Update: {
          notice_id?: string
          read_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notice_reads_notice_id_fkey"
            columns: ["notice_id"]
            isOneToOne: false
            referencedRelation: "notices"
            referencedColumns: ["id"]
          },
        ]
      }
      notice_seen_keys: {
        Row: {
          item_key: string
          seen_at: string
          user_id: string
        }
        Insert: {
          item_key: string
          seen_at?: string
          user_id: string
        }
        Update: {
          item_key?: string
          seen_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notices: {
        Row: {
          audience: string
          body_bn: string
          body_en: string
          created_at: string
          enabled: boolean
          ends_on: string | null
          id: string
          level: string
          starts_on: string | null
          target_ids: string[]
          title_bn: string
          title_en: string
        }
        Insert: {
          audience?: string
          body_bn?: string
          body_en?: string
          created_at?: string
          enabled?: boolean
          ends_on?: string | null
          id?: string
          level?: string
          starts_on?: string | null
          target_ids?: string[]
          title_bn?: string
          title_en?: string
        }
        Update: {
          audience?: string
          body_bn?: string
          body_en?: string
          created_at?: string
          enabled?: boolean
          ends_on?: string | null
          id?: string
          level?: string
          starts_on?: string | null
          target_ids?: string[]
          title_bn?: string
          title_en?: string
        }
        Relationships: []
      }
      order_payments: {
        Row: {
          amount: number
          category: string
          created_at: string
          details: string
          direction: string
          id: string
          images: string[]
          method: string
          order_id: string | null
          paid_on: string
          party: string
          party_id: string | null
          purpose: string
          ref: string
          user_id: string
        }
        Insert: {
          amount?: number
          category?: string
          created_at?: string
          details?: string
          direction?: string
          id?: string
          images?: string[]
          method?: string
          order_id?: string | null
          paid_on?: string
          party?: string
          party_id?: string | null
          purpose?: string
          ref?: string
          user_id: string
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string
          details?: string
          direction?: string
          id?: string
          images?: string[]
          method?: string
          order_id?: string | null
          paid_on?: string
          party?: string
          party_id?: string | null
          purpose?: string
          ref?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_payments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "shop_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_payments_party_id_fkey"
            columns: ["party_id"]
            isOneToOne: false
            referencedRelation: "parties"
            referencedColumns: ["id"]
          },
        ]
      }
      parties: {
        Row: {
          created_at: string
          favorite: boolean
          group_label: string
          id: string
          images: string[]
          kind: string
          name: string
          note: string
          phone: string
          phones: Json
          role: string
          sort_order: number
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          favorite?: boolean
          group_label?: string
          id?: string
          images?: string[]
          kind?: string
          name?: string
          note?: string
          phone?: string
          phones?: Json
          role?: string
          sort_order?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          favorite?: boolean
          group_label?: string
          id?: string
          images?: string[]
          kind?: string
          name?: string
          note?: string
          phone?: string
          phones?: Json
          role?: string
          sort_order?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      party_bills: {
        Row: {
          amount: number
          billed_on: string
          created_at: string
          id: string
          note: string
          order_id: string | null
          party_id: string | null
          step: string
          user_id: string
        }
        Insert: {
          amount?: number
          billed_on?: string
          created_at?: string
          id?: string
          note?: string
          order_id?: string | null
          party_id?: string | null
          step?: string
          user_id: string
        }
        Update: {
          amount?: number
          billed_on?: string
          created_at?: string
          id?: string
          note?: string
          order_id?: string | null
          party_id?: string | null
          step?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "party_bills_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "shop_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "party_bills_party_id_fkey"
            columns: ["party_id"]
            isOneToOne: false
            referencedRelation: "parties"
            referencedColumns: ["id"]
          },
        ]
      }
      party_notes: {
        Row: {
          at_time: string
          created_at: string
          details: string
          id: string
          images: string[]
          on_date: string
          party_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          at_time?: string
          created_at?: string
          details?: string
          id?: string
          images?: string[]
          on_date?: string
          party_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          at_time?: string
          created_at?: string
          details?: string
          id?: string
          images?: string[]
          on_date?: string
          party_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "party_notes_party_id_fkey"
            columns: ["party_id"]
            isOneToOne: false
            referencedRelation: "parties"
            referencedColumns: ["id"]
          },
        ]
      }
      password_link_codes: {
        Row: {
          action_link: string
          code: string
          created_at: string
          expires_at: string
          used_at: string | null
          user_id: string
        }
        Insert: {
          action_link: string
          code: string
          created_at?: string
          expires_at?: string
          used_at?: string | null
          user_id: string
        }
        Update: {
          action_link?: string
          code?: string
          created_at?: string
          expires_at?: string
          used_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      phone_otps: {
        Row: {
          attempts: number
          code_hash: string
          created_at: string
          expires_at: string
          id: string
          ip: string
          phone_key: string
          provider: string
          purpose: string
          used_at: string | null
          verified_at: string | null
        }
        Insert: {
          attempts?: number
          code_hash: string
          created_at?: string
          expires_at: string
          id?: string
          ip?: string
          phone_key: string
          provider?: string
          purpose: string
          used_at?: string | null
          verified_at?: string | null
        }
        Update: {
          attempts?: number
          code_hash?: string
          created_at?: string
          expires_at?: string
          id?: string
          ip?: string
          phone_key?: string
          provider?: string
          purpose?: string
          used_at?: string | null
          verified_at?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          address: string
          city: string
          company: string
          country: string
          created_at: string
          customer_no: number | null
          email: string
          full_name: string
          id: string
          phone: string
          phone_verified_at: string | null
          phones: Json
          updated_at: string
          zip: string
        }
        Insert: {
          address?: string
          city?: string
          company?: string
          country?: string
          created_at?: string
          customer_no?: number | null
          email?: string
          full_name?: string
          id: string
          phone?: string
          phone_verified_at?: string | null
          phones?: Json
          updated_at?: string
          zip?: string
        }
        Update: {
          address?: string
          city?: string
          company?: string
          country?: string
          created_at?: string
          customer_no?: number | null
          email?: string
          full_name?: string
          id?: string
          phone?: string
          phone_verified_at?: string | null
          phones?: Json
          updated_at?: string
          zip?: string
        }
        Relationships: []
      }
      quick_tasks: {
        Row: {
          created_at: string
          details: string
          done_at: string | null
          due_at: string | null
          id: string
          sort_order: number
          title: string
          user_id: string
        }
        Insert: {
          created_at?: string
          details?: string
          done_at?: string | null
          due_at?: string | null
          id?: string
          sort_order?: number
          title?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          details?: string
          done_at?: string | null
          due_at?: string | null
          id?: string
          sort_order?: number
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      seo_settings: {
        Row: {
          description: string
          extra: Json
          keywords: string
          noindex: boolean
          og_image: string
          route: string
          title: string
          updated_at: string
        }
        Insert: {
          description?: string
          extra?: Json
          keywords?: string
          noindex?: boolean
          og_image?: string
          route: string
          title?: string
          updated_at?: string
        }
        Update: {
          description?: string
          extra?: Json
          keywords?: string
          noindex?: boolean
          og_image?: string
          route?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      shop_orders: {
        Row: {
          confirmed_on: string | null
          created_at: string
          customer: string
          customer_id: string | null
          due_date: string | null
          favorite: boolean
          id: string
          images: string[]
          items: Json
          note: string
          phone: string
          phones: Json
          price: number
          quotation_id: string | null
          sort_order: number
          source: string
          status: string
          steps: Json
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          confirmed_on?: string | null
          created_at?: string
          customer?: string
          customer_id?: string | null
          due_date?: string | null
          favorite?: boolean
          id?: string
          images?: string[]
          items?: Json
          note?: string
          phone?: string
          phones?: Json
          price?: number
          quotation_id?: string | null
          sort_order?: number
          source?: string
          status?: string
          steps?: Json
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          confirmed_on?: string | null
          created_at?: string
          customer?: string
          customer_id?: string | null
          due_date?: string | null
          favorite?: boolean
          id?: string
          images?: string[]
          items?: Json
          note?: string
          phone?: string
          phones?: Json
          price?: number
          quotation_id?: string | null
          sort_order?: number
          source?: string
          status?: string
          steps?: Json
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shop_orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "parties"
            referencedColumns: ["id"]
          },
        ]
      }
      shop_tasks: {
        Row: {
          created_at: string
          done: boolean
          due_date: string | null
          id: string
          order_id: string | null
          party_id: string | null
          title: string
          user_id: string
        }
        Insert: {
          created_at?: string
          done?: boolean
          due_date?: string | null
          id?: string
          order_id?: string | null
          party_id?: string | null
          title?: string
          user_id: string
        }
        Update: {
          created_at?: string
          done?: boolean
          due_date?: string | null
          id?: string
          order_id?: string | null
          party_id?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shop_tasks_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "shop_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shop_tasks_party_id_fkey"
            columns: ["party_id"]
            isOneToOne: false
            referencedRelation: "parties"
            referencedColumns: ["id"]
          },
        ]
      }
      site_pages: {
        Row: {
          data: Json
          slug: string
          updated_at: string
        }
        Insert: {
          data?: Json
          slug: string
          updated_at?: string
        }
        Update: {
          data?: Json
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      sms_log: {
        Row: {
          created_at: string
          delivery: string
          detail: string
          dial: string
          http_status: number | null
          id: string
          message_id: string
          ok: boolean
          provider: string
          reason: string
        }
        Insert: {
          created_at?: string
          delivery?: string
          detail?: string
          dial?: string
          http_status?: number | null
          id?: string
          message_id?: string
          ok?: boolean
          provider?: string
          reason?: string
        }
        Update: {
          created_at?: string
          delivery?: string
          detail?: string
          dial?: string
          http_status?: number | null
          id?: string
          message_id?: string
          ok?: boolean
          provider?: string
          reason?: string
        }
        Relationships: []
      }
      subscription_cancel_requests: {
        Row: {
          created_at: string
          id: string
          reason: string
          resolved_at: string | null
          status: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          reason?: string
          resolved_at?: string | null
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          reason?: string
          resolved_at?: string | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      subscription_payments: {
        Row: {
          amount: number
          created_at: string
          created_by: string | null
          days_added: number
          id: string
          images: string[]
          new_end: string | null
          note: string
          paid_on: string
          request_id: string | null
          user_id: string
        }
        Insert: {
          amount?: number
          created_at?: string
          created_by?: string | null
          days_added?: number
          id?: string
          images?: string[]
          new_end?: string | null
          note?: string
          paid_on?: string
          request_id?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          created_by?: string | null
          days_added?: number
          id?: string
          images?: string[]
          new_end?: string | null
          note?: string
          paid_on?: string
          request_id?: string | null
          user_id?: string
        }
        Relationships: []
      }
      subscription_plans: {
        Row: {
          badge: string
          currency: string
          enabled: boolean
          features: string[]
          id: string
          name: string
          note: string
          per: string
          price: number
          region: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          badge?: string
          currency?: string
          enabled?: boolean
          features?: string[]
          id: string
          name?: string
          note?: string
          per?: string
          price?: number
          region?: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          badge?: string
          currency?: string
          enabled?: boolean
          features?: string[]
          id?: string
          name?: string
          note?: string
          per?: string
          price?: number
          region?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      user_devices: {
        Row: {
          device_id: string
          first_seen: string
          label: string
          last_ip: string
          last_place: string
          last_seen: string
          user_id: string
        }
        Insert: {
          device_id: string
          first_seen?: string
          label?: string
          last_ip?: string
          last_place?: string
          last_seen?: string
          user_id: string
        }
        Update: {
          device_id?: string
          first_seen?: string
          label?: string
          last_ip?: string
          last_place?: string
          last_seen?: string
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
      user_settings: {
        Row: {
          data: Json
          updated_at: string
          user_id: string
        }
        Insert: {
          data?: Json
          updated_at?: string
          user_id: string
        }
        Update: {
          data?: Json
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
      account_is_active: { Args: never; Returns: boolean }
      admin_activate_member:
        | {
            Args: {
              p_amount: number
              p_end: string
              p_note: string
              p_start: string
              p_user: string
            }
            Returns: Json
          }
        | {
            Args: {
              p_amount: number
              p_end: string
              p_note: string
              p_plan: string
              p_start: string
              p_user: string
            }
            Returns: Json
          }
      admin_customer_owns_media: {
        Args: { _bucket: string; _path: string; _user: string }
        Returns: boolean
      }
      admin_email_status: {
        Args: { p_ids: string[] }
        Returns: {
          confirmed: boolean
          trial_ends_at: string
          user_id: string
        }[]
      }
      admin_extend_membership: {
        Args: {
          p_amount: number
          p_days: number
          p_note: string
          p_request: string
          p_user: string
        }
        Returns: Json
      }
      admin_force_signout: { Args: { p_user: string }; Returns: undefined }
      admin_grant_trial: {
        Args: { p_days: number; p_user: string }
        Returns: undefined
      }
      admin_grant_trial_hours: {
        Args: { p_days: number; p_hours: number; p_user: string }
        Returns: undefined
      }
      admin_members_list: {
        Args: {
          p_filter?: string
          p_page?: number
          p_region?: string
          p_scope?: string
          p_search?: string
          p_sort?: string
        }
        Returns: Json
      }
      admin_pending_email: { Args: { p_user: string }; Returns: string }
      admin_publish_market: {
        Args: { p_data: Json; p_expected: Json }
        Returns: number
      }
      admin_reorder_members: {
        Args: { p_ids: string[]; p_offset: number }
        Returns: undefined
      }
      admin_reset_app_pin: { Args: { p_user: string }; Returns: undefined }
      admin_save_member: {
        Args: {
          p_end: string
          p_notes: Json
          p_profile: Json
          p_start: string
          p_started: string
          p_user: string
        }
        Returns: undefined
      }
      admin_set_admin: {
        Args: { p_on: boolean; p_user: string }
        Returns: undefined
      }
      admin_set_plan: {
        Args: { p_full: boolean; p_market: boolean; p_user: string }
        Returns: undefined
      }
      admin_set_plan_scope: {
        Args: { p_scope: string; p_user: string }
        Returns: undefined
      }
      admin_shift_trial: {
        Args: { p_days: number; p_user: string }
        Returns: string
      }
      admin_shift_trial_hours: {
        Args: { p_days: number; p_hours: number; p_user: string }
        Returns: string
      }
      area_pin_unlocked: { Args: { p_area: string }; Returns: boolean }
      bin_cycle_start: { Args: never; Returns: string }
      bin_cycle_start_for: { Args: { p_user: string }; Returns: string }
      check_app_pin: { Args: { p_pin: string }; Returns: boolean }
      current_pin_session: { Args: never; Returns: string }
      get_app_locks: { Args: never; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_area_unlocked: { Args: { p_area: string }; Returns: boolean }
      list_classified_trash: {
        Args: never
        Returns: {
          customer: string
          deleted_at: string
          grand_total: number
          id: string
          kind: string
          server_now: string
          subtype: string
          title: string
        }[]
      }
      list_quotation_trash: {
        Args: never
        Returns: {
          customer: string
          deleted_at: string
          grand_total: number
          id: string
          kind: string
          server_now: string
          title: string
        }[]
      }
      lock_app_areas: { Args: never; Returns: undefined }
      log_password_change: { Args: never; Returns: undefined }
      login_emails_for_phone: { Args: { p_key: string }; Returns: string[] }
      my_trial_grace: { Args: never; Returns: boolean }
      notice_visible: {
        Args: { p_audience: string; p_targets: string[] }
        Returns: boolean
      }
      notice_visible_at: {
        Args: { p_audience: string; p_created: string; p_targets: string[] }
        Returns: boolean
      }
      notify_trial: {
        Args: { p_end: string; p_start: string; p_user: string }
        Returns: undefined
      }
      profile_phone_keys: {
        Args: { p_phone: string; p_phones: Json }
        Returns: string[]
      }
      purge_expired_quotations: { Args: never; Returns: undefined }
      quotation_trash_action: {
        Args: { p_action: string; p_id?: string; p_kind: string }
        Returns: number
      }
      reorder_home_content: {
        Args: { _ids: string[]; _kind: string }
        Returns: undefined
      }
      reset_app_pin: { Args: never; Returns: undefined }
      resolve_account_support: { Args: { p_id: string }; Returns: undefined }
      resolve_cancel_request: { Args: { p_id: string }; Returns: undefined }
      set_app_locks: {
        Args: { p_locks: Json; p_new: string; p_old: string }
        Returns: undefined
      }
      set_my_region: { Args: never; Returns: string }
      storage_usage: { Args: { p_user?: string }; Returns: Json }
      trash_item_detail: {
        Args: { p_id: string; p_kind: string }
        Returns: Json
      }
      trial_days: { Args: never; Returns: number }
      trial_grace: { Args: { p_user: string }; Returns: boolean }
      unlock_app_area: {
        Args: { p_area: string; p_pin: string }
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
      app_role: ["admin", "moderator", "user", "staff"],
    },
  },
} as const
