import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Database = {
  public: {
    Tables: {
      pastor_profiles: {
        Row: {
          id: string;
          full_name: string;
          email: string | null;
          church_name: string | null;
          denomination: string | null;
          years_in_ministry: number;
          location: string | null;
          bio: string | null;
          photo_url: string | null;
          specializations: string[];
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<
          Database['public']['Tables']['pastor_profiles']['Row'],
          'created_at' | 'updated_at'
        >;
        Update: Partial<Database['public']['Tables']['pastor_profiles']['Insert']>;
      };
      forums: {
        Row: {
          id: string;
          title: string;
          description: string | null;
          is_private: boolean;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          description?: string | null;
          is_private?: boolean;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['forums']['Insert']>;
      };
      forum_posts: {
        Row: {
          id: string;
          forum_id: string;
          author_id: string;
          title: string;
          content: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          forum_id: string;
          author_id: string;
          title: string;
          content: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['forum_posts']['Insert']>;
      };
      mentorship_groups: {
        Row: {
          id: string;
          name: string;
          description: string | null;
          max_members: number;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          description?: string | null;
          max_members?: number;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['mentorship_groups']['Insert']>;
      };
      mentorship_resources: {
        Row: {
          id: string;
          group_id: string;
          title: string;
          description: string | null;
          url: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          group_id: string;
          title: string;
          description?: string | null;
          url?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['mentorship_resources']['Insert']>;
      };
      mentorship_webinars: {
        Row: {
          id: string;
          group_id: string;
          title: string;
          description: string | null;
          start_time: string | null;
          end_time: string | null;
          join_url: string | null;
          recording_url: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          group_id: string;
          title: string;
          description?: string | null;
          start_time?: string | null;
          end_time?: string | null;
          join_url?: string | null;
          recording_url?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['mentorship_webinars']['Insert']>;
      };
      mentorship_announcements: {
        Row: {
          id: string;
          group_id: string;
          title: string;
          body: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          group_id: string;
          title: string;
          body?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['mentorship_announcements']['Insert']>;
      };
      mentorship_events: {
        Row: {
          id: string;
          group_id: string;
          name: string;
          description: string | null;
          location: string | null;
          start_time: string | null;
          end_time: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          group_id: string;
          name: string;
          description?: string | null;
          location?: string | null;
          start_time?: string | null;
          end_time?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['mentorship_events']['Insert']>;
      };
      donations: {
        Row: {
          id: string;
          donor_id: string | null;
          amount: number;
          currency: string;
          status: string;
          payment_method: string | null;
          message: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          donor_id?: string | null;
          amount: number;
          currency?: string;
          status?: string;
          payment_method?: string | null;
          message?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['donations']['Insert']>;
      };
      pastor_chats: {
        Row: {
          id: string;
          created_by: string | null;
          is_group: boolean;
          last_message_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          created_by?: string | null;
          is_group?: boolean;
          last_message_at?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['pastor_chats']['Insert']>;
      };
      pastor_chat_participants: {
        Row: {
          id: string;
          thread_id: string;
          user_id: string;
          joined_at: string;
        };
        Insert: {
          id?: string;
          thread_id: string;
          user_id: string;
          joined_at?: string;
        };
        Update: Partial<Database['public']['Tables']['pastor_chat_participants']['Insert']>;
      };
      pastor_chat_messages: {
        Row: {
          id: string;
          thread_id: string;
          sender_id: string;
          content: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          thread_id: string;
          sender_id: string;
          content: string;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['pastor_chat_messages']['Insert']>;
      };
    };
    Functions: {
      create_direct_chat: {
        Args: { partner_id: string };
        Returns: string;
      };
    };
  };
};
