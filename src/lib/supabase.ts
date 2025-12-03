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
        Insert: Omit<Database['public']['Tables']['pastor_profiles']['Row'], 'created_at' | 'updated_at'>;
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
      };
    };
  };
};
