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
      audit_logs: {
        Row: {
          action: string
          actor: string
          created_at: string
          id: string
          metadata: string | null
          status: Database["public"]["Enums"]["audit_log_status"]
          target: string
          type: Database["public"]["Enums"]["audit_log_type"]
        }
        Insert: {
          action: string
          actor?: string
          created_at?: string
          id?: string
          metadata?: string | null
          status?: Database["public"]["Enums"]["audit_log_status"]
          target?: string
          type: Database["public"]["Enums"]["audit_log_type"]
        }
        Update: {
          action?: string
          actor?: string
          created_at?: string
          id?: string
          metadata?: string | null
          status?: Database["public"]["Enums"]["audit_log_status"]
          target?: string
          type?: Database["public"]["Enums"]["audit_log_type"]
        }
        Relationships: []
      }
      clients: {
        Row: {
          created_at: string
          email: string
          hotel_name: string
          id: string
          last_active: string | null
          notes: string | null
          owner_name: string
          phone: string | null
          plan: Database["public"]["Enums"]["client_plan"]
          property_size: number | null
          status: Database["public"]["Enums"]["client_status"]
          trial_ends_at: string | null
          updated_at: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          email: string
          hotel_name: string
          id?: string
          last_active?: string | null
          notes?: string | null
          owner_name: string
          phone?: string | null
          plan?: Database["public"]["Enums"]["client_plan"]
          property_size?: number | null
          status?: Database["public"]["Enums"]["client_status"]
          trial_ends_at?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          hotel_name?: string
          id?: string
          last_active?: string | null
          notes?: string | null
          owner_name?: string
          phone?: string | null
          plan?: Database["public"]["Enums"]["client_plan"]
          property_size?: number | null
          status?: Database["public"]["Enums"]["client_status"]
          trial_ends_at?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      guests: {
        Row: {
          client_id: string
          created_at: string
          email: string | null
          first_name: string
          id: string
          id_document: string | null
          last_name: string
          nationality: string | null
          notes: string | null
          phone: string | null
          total_stays: number
          updated_at: string
        }
        Insert: {
          client_id: string
          created_at?: string
          email?: string | null
          first_name: string
          id?: string
          id_document?: string | null
          last_name: string
          nationality?: string | null
          notes?: string | null
          phone?: string | null
          total_stays?: number
          updated_at?: string
        }
        Update: {
          client_id?: string
          created_at?: string
          email?: string | null
          first_name?: string
          id?: string
          id_document?: string | null
          last_name?: string
          nationality?: string | null
          notes?: string | null
          phone?: string | null
          total_stays?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "guests_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      hotel_settings: {
        Row: {
          client_id: string
          created_at: string
          id: string
          key: string
          updated_at: string
          value: string
        }
        Insert: {
          client_id: string
          created_at?: string
          id?: string
          key: string
          updated_at?: string
          value?: string
        }
        Update: {
          client_id?: string
          created_at?: string
          id?: string
          key?: string
          updated_at?: string
          value?: string
        }
        Relationships: [
          {
            foreignKeyName: "hotel_settings_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      inbox_conversations: {
        Row: {
          assigned_to_user_id: string | null
          client_id: string
          contact_avatar_url: string | null
          contact_email: string | null
          contact_handle: string | null
          contact_name: string
          contact_phone: string | null
          created_at: string
          external_id: string | null
          guest_id: string | null
          id: string
          last_message_at: string
          last_message_preview: string
          platform: Database["public"]["Enums"]["inbox_platform"]
          status: Database["public"]["Enums"]["inbox_conv_status"]
          unread_count: number
          updated_at: string
        }
        Insert: {
          assigned_to_user_id?: string | null
          client_id: string
          contact_avatar_url?: string | null
          contact_email?: string | null
          contact_handle?: string | null
          contact_name?: string
          contact_phone?: string | null
          created_at?: string
          external_id?: string | null
          guest_id?: string | null
          id?: string
          last_message_at?: string
          last_message_preview?: string
          platform?: Database["public"]["Enums"]["inbox_platform"]
          status?: Database["public"]["Enums"]["inbox_conv_status"]
          unread_count?: number
          updated_at?: string
        }
        Update: {
          assigned_to_user_id?: string | null
          client_id?: string
          contact_avatar_url?: string | null
          contact_email?: string | null
          contact_handle?: string | null
          contact_name?: string
          contact_phone?: string | null
          created_at?: string
          external_id?: string | null
          guest_id?: string | null
          id?: string
          last_message_at?: string
          last_message_preview?: string
          platform?: Database["public"]["Enums"]["inbox_platform"]
          status?: Database["public"]["Enums"]["inbox_conv_status"]
          unread_count?: number
          updated_at?: string
        }
        Relationships: []
      }
      inbox_internal_notes: {
        Row: {
          author_name: string
          author_user_id: string | null
          body: string
          client_id: string
          conversation_id: string
          created_at: string
          id: string
        }
        Insert: {
          author_name?: string
          author_user_id?: string | null
          body: string
          client_id: string
          conversation_id: string
          created_at?: string
          id?: string
        }
        Update: {
          author_name?: string
          author_user_id?: string | null
          body?: string
          client_id?: string
          conversation_id?: string
          created_at?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "inbox_internal_notes_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "inbox_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      inbox_messages: {
        Row: {
          attachments: Json
          body: string
          client_id: string
          conversation_id: string
          created_at: string
          direction: Database["public"]["Enums"]["inbox_msg_direction"]
          external_id: string | null
          id: string
          sender_name: string
          sender_user_id: string | null
          status: Database["public"]["Enums"]["inbox_msg_status"]
        }
        Insert: {
          attachments?: Json
          body?: string
          client_id: string
          conversation_id: string
          created_at?: string
          direction: Database["public"]["Enums"]["inbox_msg_direction"]
          external_id?: string | null
          id?: string
          sender_name?: string
          sender_user_id?: string | null
          status?: Database["public"]["Enums"]["inbox_msg_status"]
        }
        Update: {
          attachments?: Json
          body?: string
          client_id?: string
          conversation_id?: string
          created_at?: string
          direction?: Database["public"]["Enums"]["inbox_msg_direction"]
          external_id?: string | null
          id?: string
          sender_name?: string
          sender_user_id?: string | null
          status?: Database["public"]["Enums"]["inbox_msg_status"]
        }
        Relationships: [
          {
            foreignKeyName: "inbox_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "inbox_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      landing_leads: {
        Row: {
          company: string | null
          conversation: Json | null
          created_at: string
          email: string
          id: string
          interest: string | null
          name: string
          notes: string | null
          phone: string | null
          source: Database["public"]["Enums"]["landing_lead_source"]
          status: Database["public"]["Enums"]["landing_lead_status"]
          updated_at: string
        }
        Insert: {
          company?: string | null
          conversation?: Json | null
          created_at?: string
          email?: string
          id?: string
          interest?: string | null
          name?: string
          notes?: string | null
          phone?: string | null
          source?: Database["public"]["Enums"]["landing_lead_source"]
          status?: Database["public"]["Enums"]["landing_lead_status"]
          updated_at?: string
        }
        Update: {
          company?: string | null
          conversation?: Json | null
          created_at?: string
          email?: string
          id?: string
          interest?: string | null
          name?: string
          notes?: string | null
          phone?: string | null
          source?: Database["public"]["Enums"]["landing_lead_source"]
          status?: Database["public"]["Enums"]["landing_lead_status"]
          updated_at?: string
        }
        Relationships: []
      }
      marketing_campaign_sends: {
        Row: {
          campaign_id: string
          clicked_at: string | null
          client_id: string
          converted_at: string | null
          created_at: string
          error_message: string | null
          guest_id: string | null
          id: string
          opened_at: string | null
          recipient_email: string | null
          recipient_name: string
          recipient_phone: string | null
          reservation_id: string | null
          revenue: number
          sent_at: string | null
          status: Database["public"]["Enums"]["campaign_send_status"]
          updated_at: string
        }
        Insert: {
          campaign_id: string
          clicked_at?: string | null
          client_id: string
          converted_at?: string | null
          created_at?: string
          error_message?: string | null
          guest_id?: string | null
          id?: string
          opened_at?: string | null
          recipient_email?: string | null
          recipient_name?: string
          recipient_phone?: string | null
          reservation_id?: string | null
          revenue?: number
          sent_at?: string | null
          status?: Database["public"]["Enums"]["campaign_send_status"]
          updated_at?: string
        }
        Update: {
          campaign_id?: string
          clicked_at?: string | null
          client_id?: string
          converted_at?: string | null
          created_at?: string
          error_message?: string | null
          guest_id?: string | null
          id?: string
          opened_at?: string | null
          recipient_email?: string | null
          recipient_name?: string
          recipient_phone?: string | null
          reservation_id?: string | null
          revenue?: number
          sent_at?: string | null
          status?: Database["public"]["Enums"]["campaign_send_status"]
          updated_at?: string
        }
        Relationships: []
      }
      marketing_campaigns: {
        Row: {
          audience: Database["public"]["Enums"]["campaign_audience"]
          body: string
          channel: Database["public"]["Enums"]["campaign_channel"]
          client_id: string
          created_at: string
          cta_label: string | null
          cta_url: string | null
          id: string
          image_url: string | null
          language: string
          name: string
          recipients_count: number
          scheduled_at: string | null
          season: Database["public"]["Enums"]["campaign_season"]
          sent_at: string | null
          status: Database["public"]["Enums"]["campaign_status"]
          subject: string
          updated_at: string
        }
        Insert: {
          audience?: Database["public"]["Enums"]["campaign_audience"]
          body?: string
          channel?: Database["public"]["Enums"]["campaign_channel"]
          client_id: string
          created_at?: string
          cta_label?: string | null
          cta_url?: string | null
          id?: string
          image_url?: string | null
          language?: string
          name: string
          recipients_count?: number
          scheduled_at?: string | null
          season?: Database["public"]["Enums"]["campaign_season"]
          sent_at?: string | null
          status?: Database["public"]["Enums"]["campaign_status"]
          subject?: string
          updated_at?: string
        }
        Update: {
          audience?: Database["public"]["Enums"]["campaign_audience"]
          body?: string
          channel?: Database["public"]["Enums"]["campaign_channel"]
          client_id?: string
          created_at?: string
          cta_label?: string | null
          cta_url?: string | null
          id?: string
          image_url?: string | null
          language?: string
          name?: string
          recipients_count?: number
          scheduled_at?: string | null
          season?: Database["public"]["Enums"]["campaign_season"]
          sent_at?: string | null
          status?: Database["public"]["Enums"]["campaign_status"]
          subject?: string
          updated_at?: string
        }
        Relationships: []
      }
      messages: {
        Row: {
          body: string
          channel: Database["public"]["Enums"]["message_channel"]
          client_id: string
          created_at: string
          id: string
          is_read: boolean
          sender_email: string | null
          sender_name: string
          subject: string
        }
        Insert: {
          body?: string
          channel?: Database["public"]["Enums"]["message_channel"]
          client_id: string
          created_at?: string
          id?: string
          is_read?: boolean
          sender_email?: string | null
          sender_name: string
          subject?: string
        }
        Update: {
          body?: string
          channel?: Database["public"]["Enums"]["message_channel"]
          client_id?: string
          created_at?: string
          id?: string
          is_read?: boolean
          sender_email?: string | null
          sender_name?: string
          subject?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      micro_page_conversations: {
        Row: {
          created_at: string
          id: string
          messages: Json
          micro_page_id: string
          session_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          messages?: Json
          micro_page_id: string
          session_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          messages?: Json
          micro_page_id?: string
          session_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "micro_page_conversations_micro_page_id_fkey"
            columns: ["micro_page_id"]
            isOneToOne: false
            referencedRelation: "micro_pages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "micro_page_conversations_micro_page_id_fkey"
            columns: ["micro_page_id"]
            isOneToOne: false
            referencedRelation: "public_micro_pages"
            referencedColumns: ["id"]
          },
        ]
      }
      micro_page_leads: {
        Row: {
          check_in: string | null
          check_out: string | null
          client_id: string
          created_at: string
          email: string | null
          guests: number | null
          id: string
          micro_page_id: string
          name: string
          notes: string | null
          phone: string | null
          source: Database["public"]["Enums"]["lead_source"]
          status: Database["public"]["Enums"]["lead_status"]
          updated_at: string
        }
        Insert: {
          check_in?: string | null
          check_out?: string | null
          client_id: string
          created_at?: string
          email?: string | null
          guests?: number | null
          id?: string
          micro_page_id: string
          name?: string
          notes?: string | null
          phone?: string | null
          source?: Database["public"]["Enums"]["lead_source"]
          status?: Database["public"]["Enums"]["lead_status"]
          updated_at?: string
        }
        Update: {
          check_in?: string | null
          check_out?: string | null
          client_id?: string
          created_at?: string
          email?: string | null
          guests?: number | null
          id?: string
          micro_page_id?: string
          name?: string
          notes?: string | null
          phone?: string | null
          source?: Database["public"]["Enums"]["lead_source"]
          status?: Database["public"]["Enums"]["lead_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "micro_page_leads_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "micro_page_leads_micro_page_id_fkey"
            columns: ["micro_page_id"]
            isOneToOne: false
            referencedRelation: "micro_pages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "micro_page_leads_micro_page_id_fkey"
            columns: ["micro_page_id"]
            isOneToOne: false
            referencedRelation: "public_micro_pages"
            referencedColumns: ["id"]
          },
        ]
      }
      micro_pages: {
        Row: {
          ai_knowledge: Json
          ai_settings: Json
          client_id: string
          created_at: string
          custom_path: string
          id: string
          published_at: string | null
          reservation_config: Json
          sections: Json
          status: Database["public"]["Enums"]["micro_page_status"]
          updated_at: string
          whatsapp_number: string | null
        }
        Insert: {
          ai_knowledge?: Json
          ai_settings?: Json
          client_id: string
          created_at?: string
          custom_path: string
          id?: string
          published_at?: string | null
          reservation_config?: Json
          sections?: Json
          status?: Database["public"]["Enums"]["micro_page_status"]
          updated_at?: string
          whatsapp_number?: string | null
        }
        Update: {
          ai_knowledge?: Json
          ai_settings?: Json
          client_id?: string
          created_at?: string
          custom_path?: string
          id?: string
          published_at?: string | null
          reservation_config?: Json
          sections?: Json
          status?: Database["public"]["Enums"]["micro_page_status"]
          updated_at?: string
          whatsapp_number?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "micro_pages_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: true
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string | null
          client_id: string | null
          created_at: string
          id: string
          kind: string
          link: string | null
          read_at: string | null
          title: string
          user_id: string
        }
        Insert: {
          body?: string | null
          client_id?: string | null
          created_at?: string
          id?: string
          kind: string
          link?: string | null
          read_at?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string | null
          client_id?: string | null
          created_at?: string
          id?: string
          kind?: string
          link?: string | null
          read_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_settings: {
        Row: {
          created_at: string
          id: string
          key: string
          updated_at: string
          value: string
        }
        Insert: {
          created_at?: string
          id?: string
          key: string
          updated_at?: string
          value?: string
        }
        Update: {
          created_at?: string
          id?: string
          key?: string
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      reservations: {
        Row: {
          advance_amount: number
          advance_confirmed_at: string | null
          advance_paid: boolean
          advance_reference: string | null
          check_in: string
          check_out: string
          client_id: string
          created_at: string
          guest_id: string | null
          guest_name: string
          id: string
          notes: string | null
          room_id: string | null
          room_name: string | null
          source: Database["public"]["Enums"]["message_channel"] | null
          status: Database["public"]["Enums"]["reservation_status"]
          total_price: number
          updated_at: string
        }
        Insert: {
          advance_amount?: number
          advance_confirmed_at?: string | null
          advance_paid?: boolean
          advance_reference?: string | null
          check_in: string
          check_out: string
          client_id: string
          created_at?: string
          guest_id?: string | null
          guest_name: string
          id?: string
          notes?: string | null
          room_id?: string | null
          room_name?: string | null
          source?: Database["public"]["Enums"]["message_channel"] | null
          status?: Database["public"]["Enums"]["reservation_status"]
          total_price?: number
          updated_at?: string
        }
        Update: {
          advance_amount?: number
          advance_confirmed_at?: string | null
          advance_paid?: boolean
          advance_reference?: string | null
          check_in?: string
          check_out?: string
          client_id?: string
          created_at?: string
          guest_id?: string | null
          guest_name?: string
          id?: string
          notes?: string | null
          room_id?: string | null
          room_name?: string | null
          source?: Database["public"]["Enums"]["message_channel"] | null
          status?: Database["public"]["Enums"]["reservation_status"]
          total_price?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reservations_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservations_guest_id_fkey"
            columns: ["guest_id"]
            isOneToOne: false
            referencedRelation: "guests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservations_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      room_pricing: {
        Row: {
          client_id: string
          created_at: string
          date: string
          id: string
          is_blocked: boolean
          min_stay: number
          price: number
          room_id: string
          updated_at: string
        }
        Insert: {
          client_id: string
          created_at?: string
          date: string
          id?: string
          is_blocked?: boolean
          min_stay?: number
          price?: number
          room_id: string
          updated_at?: string
        }
        Update: {
          client_id?: string
          created_at?: string
          date?: string
          id?: string
          is_blocked?: boolean
          min_stay?: number
          price?: number
          room_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "room_pricing_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "room_pricing_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      rooms: {
        Row: {
          amenities: string[] | null
          capacity: number
          client_id: string
          created_at: string
          floor: number | null
          id: string
          name: string
          notes: string | null
          price_per_night: number
          status: Database["public"]["Enums"]["room_status"]
          type: Database["public"]["Enums"]["room_type"]
          updated_at: string
        }
        Insert: {
          amenities?: string[] | null
          capacity?: number
          client_id: string
          created_at?: string
          floor?: number | null
          id?: string
          name: string
          notes?: string | null
          price_per_night?: number
          status?: Database["public"]["Enums"]["room_status"]
          type?: Database["public"]["Enums"]["room_type"]
          updated_at?: string
        }
        Update: {
          amenities?: string[] | null
          capacity?: number
          client_id?: string
          created_at?: string
          floor?: number | null
          id?: string
          name?: string
          notes?: string | null
          price_per_night?: number
          status?: Database["public"]["Enums"]["room_status"]
          type?: Database["public"]["Enums"]["room_type"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rooms_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      public_micro_pages: {
        Row: {
          client_id: string | null
          created_at: string | null
          custom_path: string | null
          id: string | null
          published_at: string | null
          reservation_config: Json | null
          sections: Json | null
          status: Database["public"]["Enums"]["micro_page_status"] | null
          updated_at: string | null
          whatsapp_number: string | null
        }
        Insert: {
          client_id?: string | null
          created_at?: string | null
          custom_path?: string | null
          id?: string | null
          published_at?: string | null
          reservation_config?: Json | null
          sections?: Json | null
          status?: Database["public"]["Enums"]["micro_page_status"] | null
          updated_at?: string | null
          whatsapp_number?: string | null
        }
        Update: {
          client_id?: string | null
          created_at?: string | null
          custom_path?: string | null
          id?: string | null
          published_at?: string | null
          reservation_config?: Json | null
          sections?: Json | null
          status?: Database["public"]["Enums"]["micro_page_status"] | null
          updated_at?: string | null
          whatsapp_number?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "micro_pages_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: true
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      admin_change_plan: {
        Args: {
          _client_id: string
          _plan: Database["public"]["Enums"]["client_plan"]
        }
        Returns: Database["public"]["Enums"]["client_plan"]
      }
      admin_extend_trial: {
        Args: { _client_id: string; _days: number }
        Returns: string
      }
      client_can_write: { Args: { _client_id: string }; Returns: boolean }
      client_has_plan_feature: {
        Args: { _client_id: string; _feature: string }
        Returns: boolean
      }
      client_room_limit: { Args: { _client_id: string }; Returns: number }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      process_trial_notifications: {
        Args: never
        Returns: {
          out_client_id: string
          out_email: string
          out_hotel_name: string
          out_kind: string
          out_trial_ends_at: string
          out_user_id: string
        }[]
      }
      user_has_plan_feature: {
        Args: { _feature: string; _user_id: string }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "hotel_owner"
      audit_log_status: "success" | "warning" | "error"
      audit_log_type:
        | "admin_action"
        | "subscription_change"
        | "auth_event"
        | "error"
        | "conversion"
      campaign_audience: "all" | "last_season" | "vip" | "inactive"
      campaign_channel: "email" | "sms" | "whatsapp" | "push"
      campaign_season:
        | "summer"
        | "winter"
        | "easter"
        | "christmas"
        | "new_year"
        | "custom"
      campaign_send_status:
        | "pending"
        | "sent"
        | "opened"
        | "clicked"
        | "converted"
        | "failed"
      campaign_status: "draft" | "scheduled" | "sending" | "sent" | "cancelled"
      client_plan: "starter" | "pro" | "business"
      client_status: "active" | "trialing" | "past_due" | "suspended"
      inbox_conv_status: "open" | "pending" | "resolved"
      inbox_msg_direction: "inbound" | "outbound"
      inbox_msg_status: "queued" | "sent" | "delivered" | "read" | "failed"
      inbox_platform:
        | "whatsapp"
        | "facebook"
        | "instagram"
        | "tiktok"
        | "email"
        | "other"
      landing_lead_source:
        | "chat"
        | "hero_cta"
        | "pricing_cta"
        | "case_study_cta"
        | "final_cta"
        | "nav_cta"
        | "footer_cta"
        | "other"
      landing_lead_status: "new" | "contacted" | "converted" | "archived"
      lead_source: "chat" | "form" | "whatsapp"
      lead_status: "new" | "contacted" | "converted"
      message_channel:
        | "email"
        | "booking_com"
        | "airbnb"
        | "phone"
        | "website"
        | "other"
        | "ai_bot"
        | "manual"
      micro_page_status: "draft" | "published"
      reservation_status:
        | "confirmed"
        | "pending"
        | "checked_in"
        | "checked_out"
        | "cancelled"
      room_status: "available" | "occupied" | "maintenance" | "cleaning"
      room_type:
        | "single"
        | "double"
        | "twin"
        | "triple"
        | "quadruple"
        | "apartment"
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
      app_role: ["admin", "hotel_owner"],
      audit_log_status: ["success", "warning", "error"],
      audit_log_type: [
        "admin_action",
        "subscription_change",
        "auth_event",
        "error",
        "conversion",
      ],
      campaign_audience: ["all", "last_season", "vip", "inactive"],
      campaign_channel: ["email", "sms", "whatsapp", "push"],
      campaign_season: [
        "summer",
        "winter",
        "easter",
        "christmas",
        "new_year",
        "custom",
      ],
      campaign_send_status: [
        "pending",
        "sent",
        "opened",
        "clicked",
        "converted",
        "failed",
      ],
      campaign_status: ["draft", "scheduled", "sending", "sent", "cancelled"],
      client_plan: ["starter", "pro", "business"],
      client_status: ["active", "trialing", "past_due", "suspended"],
      inbox_conv_status: ["open", "pending", "resolved"],
      inbox_msg_direction: ["inbound", "outbound"],
      inbox_msg_status: ["queued", "sent", "delivered", "read", "failed"],
      inbox_platform: [
        "whatsapp",
        "facebook",
        "instagram",
        "tiktok",
        "email",
        "other",
      ],
      landing_lead_source: [
        "chat",
        "hero_cta",
        "pricing_cta",
        "case_study_cta",
        "final_cta",
        "nav_cta",
        "footer_cta",
        "other",
      ],
      landing_lead_status: ["new", "contacted", "converted", "archived"],
      lead_source: ["chat", "form", "whatsapp"],
      lead_status: ["new", "contacted", "converted"],
      message_channel: [
        "email",
        "booking_com",
        "airbnb",
        "phone",
        "website",
        "other",
        "ai_bot",
        "manual",
      ],
      micro_page_status: ["draft", "published"],
      reservation_status: [
        "confirmed",
        "pending",
        "checked_in",
        "checked_out",
        "cancelled",
      ],
      room_status: ["available", "occupied", "maintenance", "cleaning"],
      room_type: [
        "single",
        "double",
        "twin",
        "triple",
        "quadruple",
        "apartment",
      ],
    },
  },
} as const
