-- M.A.T.E. Row Level Security & Cross-Tenant Ownership Policies
-- Migration: 000002_rls_policies.sql

-- Enable RLS on EVERY exposed table
alter table public.profiles enable row level security;
alter table public.user_preferences enable row level security;
alter table public.subjects enable row level security;
alter table public.youtube_connections enable row level security;
alter table public.youtube_oauth_tokens enable row level security;
alter table public.oauth_states enable row level security;
alter table public.playlists enable row level security;
alter table public.videos enable row level security;
alter table public.playlist_items enable row level security;
alter table public.video_progress enable row level security;
alter table public.documents enable row level security;
alter table public.document_progress enable row level security;
alter table public.notes enable row level security;
alter table public.highlights enable row level security;
alter table public.annotations enable row level security;
alter table public.bookmarks enable row level security;
alter table public.tasks enable row level security;
alter table public.study_sessions enable row level security;
alter table public.daily_activity enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.ai_conversations enable row level security;
alter table public.ai_messages enable row level security;
alter table public.ai_usage_logs enable row level security;

-- Private server-only tables: explicitly revoke client access
revoke all on public.youtube_oauth_tokens from anon, authenticated;
revoke all on public.oauth_states from anon, authenticated;

-- PROFILES
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);
create policy "profiles_delete_own" on public.profiles
  for delete using (auth.uid() = id);

-- USER PREFERENCES
create policy "prefs_select_own" on public.user_preferences
  for select using (auth.uid() = user_id);
create policy "prefs_insert_own" on public.user_preferences
  for insert with check (auth.uid() = user_id);
create policy "prefs_update_own" on public.user_preferences
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "prefs_delete_own" on public.user_preferences
  for delete using (auth.uid() = user_id);

-- SUBJECTS
create policy "subjects_all_own" on public.subjects
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- YOUTUBE CONNECTIONS (read-only metadata for client; mutations via Edge Function/service role)
create policy "yt_conn_select_own" on public.youtube_connections
  for select using (auth.uid() = user_id);
create policy "yt_conn_delete_own" on public.youtube_connections
  for delete using (auth.uid() = user_id);

-- PLAYLISTS (prevent referencing another user's subject)
create policy "playlists_select_own" on public.playlists
  for select using (auth.uid() = user_id);
create policy "playlists_insert_own" on public.playlists
  for insert with check (
    auth.uid() = user_id
    and (subject_id is null or exists (select 1 from public.subjects s where s.id = subject_id and s.user_id = auth.uid()))
  );
create policy "playlists_update_own" on public.playlists
  for update using (auth.uid() = user_id) with check (
    auth.uid() = user_id
    and (subject_id is null or exists (select 1 from public.subjects s where s.id = subject_id and s.user_id = auth.uid()))
  );
create policy "playlists_delete_own" on public.playlists
  for delete using (auth.uid() = user_id);

-- VIDEOS
create policy "videos_all_own" on public.videos
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- PLAYLIST_ITEMS (verify parent playlist AND video belong to auth.uid())
create policy "playlist_items_select_own" on public.playlist_items
  for select using (auth.uid() = user_id);
create policy "playlist_items_insert_own" on public.playlist_items
  for insert with check (
    auth.uid() = user_id
    and exists (select 1 from public.playlists p where p.id = playlist_id and p.user_id = auth.uid())
    and exists (select 1 from public.videos v where v.id = video_id and v.user_id = auth.uid())
  );
create policy "playlist_items_update_own" on public.playlist_items
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "playlist_items_delete_own" on public.playlist_items
  for delete using (auth.uid() = user_id);

-- VIDEO_PROGRESS
create policy "video_progress_all_own" on public.video_progress
  for all using (auth.uid() = user_id) with check (
    auth.uid() = user_id
    and exists (select 1 from public.videos v where v.id = video_id and v.user_id = auth.uid())
  );

-- DOCUMENTS
create policy "documents_all_own" on public.documents
  for all using (auth.uid() = user_id) with check (
    auth.uid() = user_id
    and (subject_id is null or exists (select 1 from public.subjects s where s.id = subject_id and s.user_id = auth.uid()))
  );

-- DOCUMENT_PROGRESS
create policy "document_progress_all_own" on public.document_progress
  for all using (auth.uid() = user_id) with check (
    auth.uid() = user_id
    and exists (select 1 from public.documents d where d.id = document_id and d.user_id = auth.uid())
  );

-- NOTES
create policy "notes_all_own" on public.notes
  for all using (auth.uid() = user_id) with check (
    auth.uid() = user_id
    and (document_id is null or exists (select 1 from public.documents d where d.id = document_id and d.user_id = auth.uid()))
    and (playlist_id is null or exists (select 1 from public.playlists p where p.id = playlist_id and p.user_id = auth.uid()))
  );

-- HIGHLIGHTS
create policy "highlights_all_own" on public.highlights
  for all using (auth.uid() = user_id) with check (
    auth.uid() = user_id
    and exists (select 1 from public.documents d where d.id = document_id and d.user_id = auth.uid())
  );

-- ANNOTATIONS
create policy "annotations_all_own" on public.annotations
  for all using (auth.uid() = user_id) with check (
    auth.uid() = user_id
    and exists (select 1 from public.documents d where d.id = document_id and d.user_id = auth.uid())
  );

-- BOOKMARKS
create policy "bookmarks_all_own" on public.bookmarks
  for all using (auth.uid() = user_id) with check (
    auth.uid() = user_id
    and exists (select 1 from public.documents d where d.id = document_id and d.user_id = auth.uid())
  );

-- TASKS
create policy "tasks_all_own" on public.tasks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- STUDY_SESSIONS
create policy "study_sessions_all_own" on public.study_sessions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- DAILY_ACTIVITY
create policy "daily_activity_all_own" on public.daily_activity
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- QUIZ_ATTEMPTS
create policy "quiz_attempts_all_own" on public.quiz_attempts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- AI_CONVERSATIONS
create policy "ai_conversations_all_own" on public.ai_conversations
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- AI_MESSAGES
create policy "ai_messages_all_own" on public.ai_messages
  for all using (auth.uid() = user_id) with check (
    auth.uid() = user_id
    and exists (select 1 from public.ai_conversations c where c.id = conversation_id and c.user_id = auth.uid())
  );

-- AI_USAGE_LOGS (read own usage; insert via Edge Function/service role)
create policy "ai_usage_select_own" on public.ai_usage_logs
  for select using (auth.uid() = user_id);
