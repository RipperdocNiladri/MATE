/**
 * Strongly-typed Supabase PostgreSQL schema matching
 * supabase/migrations/20261230000001_initial_schema.sql
 */

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string | null;
          display_name: string;
          avatar_url: string | null;
          timezone: string;
          daily_study_goal_minutes: number;
          onboarding_completed: boolean;
          last_active_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['profiles']['Row']> & {
          id: string;
          email: string;
        };
        Update: Partial<Database['public']['Tables']['profiles']['Row']>;
      };
      user_preferences: {
        Row: {
          user_id: string;
          theme: 'light' | 'dark' | 'system';
          font_size: 'sm' | 'md' | 'lg';
          reduced_motion: boolean;
          default_playback_speed: number;
          autoplay_next: boolean;
          default_focus_minutes: number;
          short_break_minutes: number;
          long_break_minutes: number;
          pomodoro_sound: boolean;
          pomodoro_notifications: boolean;
          pomodoro_auto_break: boolean;
          notifications_enabled: boolean;
          ai_data_consent: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['user_preferences']['Row']> & { user_id: string };
        Update: Partial<Database['public']['Tables']['user_preferences']['Row']>;
      };
      subjects: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          short_name: string;
          tone: 'sage' | 'sky' | 'lavender' | 'peach';
          icon: 'code' | 'sigma' | 'zap' | 'flask' | 'book';
          description: string;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['subjects']['Row'], 'id' | 'created_at' | 'updated_at'> & { id?: string };
        Update: Partial<Database['public']['Tables']['subjects']['Row']>;
      };
      youtube_connections: {
        Row: {
          id: string;
          user_id: string;
          channel_id: string;
          channel_title: string;
          channel_thumbnail: string | null;
          status: 'connected' | 'expired' | 'revoked' | 'error';
          scope: string;
          last_synced_at: string | null;
          last_error: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['youtube_connections']['Row']>;
        Update: Partial<Database['public']['Tables']['youtube_connections']['Row']>;
      };
      playlists: {
        Row: {
          id: string;
          user_id: string;
          subject_id: string | null;
          source: 'manual' | 'youtube_oauth';
          kind: 'playlist' | 'video';
          youtube_playlist_id: string | null;
          title: string;
          channel_name: string;
          description: string;
          thumbnail_url: string | null;
          video_count: number;
          total_duration_seconds: number;
          is_favorite: boolean;
          custom_sections: unknown;
          last_synced_at: string | null;
          last_studied_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['playlists']['Row']> & { user_id: string; title: string };
        Update: Partial<Database['public']['Tables']['playlists']['Row']>;
      };
      videos: {
        Row: {
          id: string;
          user_id: string;
          youtube_video_id: string;
          title: string;
          channel_name: string;
          description: string;
          thumbnail_url: string | null;
          duration_seconds: number;
          availability: 'public' | 'unlisted' | 'private' | 'deleted' | 'unavailable';
          embeddable: boolean;
          fetched_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['videos']['Row']> & { user_id: string; youtube_video_id: string; title: string };
        Update: Partial<Database['public']['Tables']['videos']['Row']>;
      };
      documents: {
        Row: {
          id: string;
          user_id: string;
          subject_id: string | null;
          title: string;
          file_name: string;
          storage_path: string;
          mime_type: string;
          kind: 'pdf' | 'txt';
          file_size_bytes: number;
          page_count: number;
          is_scanned_likely: boolean;
          is_favorite: boolean;
          thumbnail_path: string | null;
          txt_preview: string | null;
          uploaded_at: string;
          last_opened_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['documents']['Row']> & {
          user_id: string;
          title: string;
          file_name: string;
          storage_path: string;
          mime_type: string;
          kind: 'pdf' | 'txt';
          file_size_bytes: number;
        };
        Update: Partial<Database['public']['Tables']['documents']['Row']>;
      };
      notes: {
        Row: {
          id: string;
          user_id: string;
          subject_id: string | null;
          playlist_id: string | null;
          video_id: string | null;
          document_id: string | null;
          title: string;
          content: string;
          category: 'personal' | 'ai' | 'chapter' | 'video' | 'general';
          pinned: boolean;
          source_page: number | null;
          source_excerpt: string | null;
          timestamps: number[];
          version: number;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['notes']['Row']> & { user_id: string };
        Update: Partial<Database['public']['Tables']['notes']['Row']>;
      };
      tasks: {
        Row: {
          id: string;
          user_id: string;
          subject_id: string | null;
          playlist_id: string | null;
          video_id: string | null;
          document_id: string | null;
          title: string;
          due_date: string;
          priority: 'low' | 'medium' | 'high';
          duration_minutes: number;
          reminder: boolean;
          completed: boolean;
          completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['tasks']['Row']> & { user_id: string; title: string };
        Update: Partial<Database['public']['Tables']['tasks']['Row']>;
      };
      study_sessions: {
        Row: {
          id: string;
          user_id: string;
          source: 'video' | 'reader' | 'focus_room';
          subject_id: string | null;
          playlist_id: string | null;
          video_id: string | null;
          document_id: string | null;
          tier: 'quick' | 'classic' | 'deep' | 'extended' | 'custom';
          started_at: string;
          ended_at: string;
          study_seconds: number;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['study_sessions']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['study_sessions']['Row']>;
      };
    };
  };
}
