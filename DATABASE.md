# M.A.T.E. — PostgreSQL Database Architecture

Schema files:
- `supabase/migrations/20261230000001_initial_schema.sql`
- `supabase/migrations/20261230000002_rls_policies.sql`
- `supabase/migrations/20261230000003_storage_buckets.sql`

## Table Overview (23 Tables)
| Domain | Tables |
| :--- | :--- |
| **Identity & Preferences** | `profiles`, `user_preferences` |
| **Organization** | `subjects` |
| **YouTube Integration** | `youtube_connections` (public metadata), `youtube_oauth_tokens` (server-only AES-GCM), `oauth_states` (server-only CSRF) |
| **Video Learning** | `playlists`, `videos`, `playlist_items`, `video_progress` |
| **Documents & Reader** | `documents`, `document_progress`, `highlights`, `annotations`, `bookmarks` |
| **Notes** | `notes` (unified general, video, timestamped, document & page notes with `version` column) |
| **Planner & Analytics** | `tasks`, `study_sessions`, `daily_activity`, `quiz_attempts` |
| **AI Workspace** | `ai_conversations`, `ai_messages`, `ai_usage_logs` |

## Key Design Decisions
- Every record uses a **UUID** primary key and belongs to a `user_id` referencing `profiles(id) ON DELETE CASCADE`.
- `handle_new_user()` trigger inserts `profiles` and `user_preferences` once on `auth.users` insert.
- Unique constraints enforce idempotency:
  - `playlists (user_id, youtube_playlist_id)`
  - `videos (user_id, youtube_video_id)`
  - `playlist_items (playlist_id, video_id)`
  - `video_progress (user_id, video_id)`
  - `daily_activity (user_id, activity_date)`
- Soft-marking `playlist_items.is_removed = true` preserves user notes and progress when creators remove a video from a YouTube playlist.
- `document_progress.pages_visited` tracks unique pages visited separately from `completed` manual/full completion.
