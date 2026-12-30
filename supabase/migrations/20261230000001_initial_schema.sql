-- M.A.T.E. Production PostgreSQL Schema
-- Minimalist Assistant for Tranquil Education
-- Migration: 000001_initial_schema.sql

create extension if not exists "pgcrypto";

-- Helper: updated_at trigger function
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- ============================================================
-- 1. PROFILES & USER PREFERENCES
-- ============================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  display_name text not null default '',
  avatar_url text,
  timezone text not null default 'UTC',
  daily_study_goal_minutes integer not null default 45 check (daily_study_goal_minutes between 5 and 720),
  onboarding_completed boolean not null default false,
  last_active_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create table if not exists public.user_preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  theme text not null default 'light' check (theme in ('light', 'dark', 'system')),
  font_size text not null default 'md' check (font_size in ('sm', 'md', 'lg')),
  reduced_motion boolean not null default false,
  default_playback_speed numeric(3,2) not null default 1.25 check (default_playback_speed between 0.25 and 2.0),
  autoplay_next boolean not null default false,
  default_focus_minutes integer not null default 25 check (default_focus_minutes between 1 and 180),
  short_break_minutes integer not null default 5 check (short_break_minutes between 1 and 60),
  long_break_minutes integer not null default 15 check (long_break_minutes between 1 and 90),
  pomodoro_sound boolean not null default true,
  pomodoro_notifications boolean not null default false,
  pomodoro_auto_break boolean not null default false,
  notifications_enabled boolean not null default true,
  ai_data_consent boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_user_preferences_updated_at
  before update on public.user_preferences
  for each row execute function public.set_updated_at();

-- Auto-create profile & preferences once on new auth.users signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_full_name text;
  v_avatar text;
begin
  v_full_name := coalesce(
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'name',
    split_part(coalesce(new.email, 'Student'), '@', 1)
  );
  v_avatar := coalesce(
    new.raw_user_meta_data ->> 'avatar_url',
    new.raw_user_meta_data ->> 'picture'
  );

  insert into public.profiles (id, email, full_name, display_name, avatar_url)
  values (new.id, coalesce(new.email, ''), v_full_name, v_full_name, v_avatar)
  on conflict (id) do nothing;

  insert into public.user_preferences (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================
-- 2. SUBJECTS
-- ============================================================
create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 80),
  short_name text not null check (char_length(trim(short_name)) between 1 and 24),
  tone text not null default 'sage' check (tone in ('sage', 'sky', 'lavender', 'peach')),
  icon text not null default 'book' check (icon in ('code', 'sigma', 'zap', 'flask', 'book')),
  description text not null default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, name)
);

create index if not exists idx_subjects_user_id on public.subjects(user_id);
create trigger trg_subjects_updated_at
  before update on public.subjects
  for each row execute function public.set_updated_at();

-- ============================================================
-- 3. YOUTUBE CONNECTIONS (public profile metadata) & PRIVATE TOKENS
-- ============================================================
create table if not exists public.youtube_connections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  channel_id text not null,
  channel_title text not null,
  channel_thumbnail text,
  status text not null default 'connected' check (status in ('connected', 'expired', 'revoked', 'error')),
  scope text not null default 'https://www.googleapis.com/auth/youtube.readonly',
  last_synced_at timestamptz,
  last_error text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_yt_connections_updated_at
  before update on public.youtube_connections
  for each row execute function public.set_updated_at();

-- Server-only encrypted OAuth token store (NO client RLS policies!)
create table if not exists public.youtube_oauth_tokens (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  encrypted_refresh_token text not null,
  encrypted_access_token text,
  access_token_expires_at timestamptz,
  key_version integer not null default 1,
  updated_at timestamptz not null default timezone('utc', now())
);

-- Server-only CSRF state tokens for OAuth callbacks
create table if not exists public.oauth_states (
  state text primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  redirect_to text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_oauth_states_expires on public.oauth_states(expires_at);

-- ============================================================
-- 4. PLAYLISTS, VIDEOS, PLAYLIST_ITEMS & VIDEO_PROGRESS
-- ============================================================
create table if not exists public.playlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  source text not null default 'manual' check (source in ('manual', 'youtube_oauth')),
  kind text not null default 'playlist' check (kind in ('playlist', 'video')),
  youtube_playlist_id text,
  title text not null check (char_length(trim(title)) between 1 and 200),
  channel_name text not null default '',
  description text not null default '',
  thumbnail_url text,
  video_count integer not null default 0 check (video_count >= 0),
  total_duration_seconds integer not null default 0 check (total_duration_seconds >= 0),
  is_favorite boolean not null default false,
  custom_sections jsonb not null default '[]'::jsonb,
  last_synced_at timestamptz,
  last_studied_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, youtube_playlist_id)
);

create index if not exists idx_playlists_user_id on public.playlists(user_id);
create index if not exists idx_playlists_subject_id on public.playlists(subject_id);
create trigger trg_playlists_updated_at
  before update on public.playlists
  for each row execute function public.set_updated_at();

create table if not exists public.videos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  youtube_video_id text not null,
  title text not null,
  channel_name text not null default '',
  description text not null default '',
  thumbnail_url text,
  duration_seconds integer not null default 0 check (duration_seconds >= 0),
  availability text not null default 'public' check (availability in ('public', 'unlisted', 'private', 'deleted', 'unavailable')),
  embeddable boolean not null default true,
  fetched_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, youtube_video_id)
);

create index if not exists idx_videos_user_id on public.videos(user_id);
create trigger trg_videos_updated_at
  before update on public.videos
  for each row execute function public.set_updated_at();

create table if not exists public.playlist_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  playlist_id uuid not null references public.playlists(id) on delete cascade,
  video_id uuid not null references public.videos(id) on delete cascade,
  position integer not null default 0 check (position >= 0),
  section_id text,
  is_removed boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  unique (playlist_id, video_id)
);

create index if not exists idx_playlist_items_playlist on public.playlist_items(playlist_id, position);
create index if not exists idx_playlist_items_user on public.playlist_items(user_id);

create table if not exists public.video_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  video_id uuid not null references public.videos(id) on delete cascade,
  playlist_id uuid references public.playlists(id) on delete set null,
  last_position_seconds integer not null default 0 check (last_position_seconds >= 0),
  watched_seconds integer not null default 0 check (watched_seconds >= 0),
  watched_intervals jsonb not null default '[]'::jsonb,
  completed boolean not null default false,
  completed_at timestamptz,
  last_watched_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, video_id)
);

create index if not exists idx_video_progress_user on public.video_progress(user_id);
create trigger trg_video_progress_updated_at
  before update on public.video_progress
  for each row execute function public.set_updated_at();

-- ============================================================
-- 5. DOCUMENTS & READING PROGRESS
-- ============================================================
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  title text not null check (char_length(trim(title)) between 1 and 200),
  file_name text not null,
  storage_path text not null unique,
  mime_type text not null,
  kind text not null check (kind in ('pdf', 'txt')),
  file_size_bytes bigint not null check (file_size_bytes > 0 and file_size_bytes <= 52428800),
  page_count integer not null default 1 check (page_count >= 1),
  is_scanned_likely boolean not null default false,
  is_favorite boolean not null default false,
  thumbnail_path text,
  txt_preview text,
  uploaded_at timestamptz not null default timezone('utc', now()),
  last_opened_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_documents_user_id on public.documents(user_id);
create index if not exists idx_documents_subject_id on public.documents(subject_id);
create trigger trg_documents_updated_at
  before update on public.documents
  for each row execute function public.set_updated_at();

create table if not exists public.document_progress (
  document_id uuid primary key references public.documents(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  current_page integer not null default 1 check (current_page >= 1),
  pages_visited integer[] not null default array[1],
  reading_progress integer not null default 0 check (reading_progress between 0 and 100),
  total_study_seconds integer not null default 0 check (total_study_seconds >= 0),
  completed boolean not null default false,
  completed_at timestamptz,
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_document_progress_user on public.document_progress(user_id);
create trigger trg_document_progress_updated_at
  before update on public.document_progress
  for each row execute function public.set_updated_at();

-- ============================================================
-- 6. NOTES, HIGHLIGHTS, ANNOTATIONS, BOOKMARKS
-- ============================================================
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  playlist_id uuid references public.playlists(id) on delete set null,
  video_id uuid references public.videos(id) on delete set null,
  document_id uuid references public.documents(id) on delete cascade,
  title text not null default 'Untitled Note',
  content text not null default '',
  category text not null default 'personal' check (category in ('personal', 'ai', 'chapter', 'video', 'general')),
  pinned boolean not null default false,
  source_page integer,
  source_excerpt text,
  timestamps integer[] not null default '{}',
  version integer not null default 1,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_notes_user_id on public.notes(user_id);
create index if not exists idx_notes_document_id on public.notes(document_id);
create index if not exists idx_notes_video_id on public.notes(video_id);
create trigger trg_notes_updated_at
  before update on public.notes
  for each row execute function public.set_updated_at();

create table if not exists public.highlights (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  document_id uuid not null references public.documents(id) on delete cascade,
  page_number integer not null check (page_number >= 1),
  text_content text not null,
  color text not null default '#EBCB7A',
  rects jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_highlights_document on public.highlights(document_id, page_number);

create table if not exists public.annotations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  document_id uuid not null references public.documents(id) on delete cascade,
  page_number integer not null check (page_number >= 1),
  kind text not null default 'draw' check (kind in ('draw', 'note', 'shape')),
  color text not null default '#496F96',
  stroke_width numeric(4,2) not null default 1.0,
  points jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_annotations_document on public.annotations(document_id, page_number);

create table if not exists public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  document_id uuid not null references public.documents(id) on delete cascade,
  page_number integer not null check (page_number >= 1),
  label text not null,
  excerpt text,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_bookmarks_document on public.bookmarks(document_id, page_number);

-- ============================================================
-- 7. TASKS, STUDY SESSIONS, DAILY ACTIVITY
-- ============================================================
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  playlist_id uuid references public.playlists(id) on delete set null,
  video_id uuid references public.videos(id) on delete set null,
  document_id uuid references public.documents(id) on delete set null,
  title text not null check (char_length(trim(title)) between 1 and 200),
  due_date date not null default current_date,
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  duration_minutes integer not null default 25 check (duration_minutes between 1 and 480),
  reminder boolean not null default false,
  completed boolean not null default false,
  completed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_tasks_user_due on public.tasks(user_id, due_date);
create trigger trg_tasks_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();

create table if not exists public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  source text not null check (source in ('video', 'reader', 'focus_room')),
  subject_id uuid references public.subjects(id) on delete set null,
  playlist_id uuid references public.playlists(id) on delete set null,
  video_id uuid references public.videos(id) on delete set null,
  document_id uuid references public.documents(id) on delete set null,
  tier text not null default 'classic' check (tier in ('quick', 'classic', 'deep', 'extended', 'custom')),
  started_at timestamptz not null,
  ended_at timestamptz not null,
  study_seconds integer not null check (study_seconds >= 0),
  created_at timestamptz not null default timezone('utc', now()),
  check (ended_at >= started_at)
);

create index if not exists idx_study_sessions_user_started on public.study_sessions(user_id, started_at desc);

create table if not exists public.daily_activity (
  user_id uuid not null references public.profiles(id) on delete cascade,
  activity_date date not null,
  video_seconds integer not null default 0 check (video_seconds >= 0),
  reading_seconds integer not null default 0 check (reading_seconds >= 0),
  focus_seconds integer not null default 0 check (focus_seconds >= 0),
  lectures_completed integer not null default 0 check (lectures_completed >= 0),
  documents_completed integer not null default 0 check (documents_completed >= 0),
  primary key (user_id, activity_date)
);

-- ============================================================
-- 8. QUIZ ATTEMPTS, AI CONVERSATIONS, MESSAGES & USAGE LOGS
-- ============================================================
create table if not exists public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  document_id uuid references public.documents(id) on delete cascade,
  video_id uuid references public.videos(id) on delete cascade,
  source text not null default 'document',
  difficulty text not null default 'medium',
  questions jsonb not null default '[]'::jsonb,
  answers jsonb not null default '{}'::jsonb,
  score integer not null check (score between 0 and 100),
  total integer not null check (total >= 1),
  correct_count integer not null default 0,
  incorrect_count integer not null default 0,
  unanswered_count integer not null default 0,
  time_taken_seconds integer not null default 0,
  weak_topics text[] not null default '{}',
  recommended_pages integer[] not null default '{}',
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_quiz_attempts_user on public.quiz_attempts(user_id, created_at desc);

create table if not exists public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  document_id uuid references public.documents(id) on delete cascade,
  video_id uuid references public.videos(id) on delete cascade,
  title text not null default 'Study Conversation',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_ai_conversations_user on public.ai_conversations(user_id);
create trigger trg_ai_conversations_updated_at
  before update on public.ai_conversations
  for each row execute function public.set_updated_at();

create table if not exists public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  conversation_id uuid not null references public.ai_conversations(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  context_label text,
  source_pages integer[] not null default '{}',
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_ai_messages_conv on public.ai_messages(conversation_id, created_at);

create table if not exists public.ai_usage_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  action text not null check (action in ('summary', 'tutor', 'quiz', 'flashcards', 'notes')),
  input_chars integer not null default 0,
  output_chars integer not null default 0,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_ai_usage_user_time on public.ai_usage_logs(user_id, created_at desc);
