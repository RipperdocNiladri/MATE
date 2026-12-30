# M.A.T.E. — Security & Privacy Architecture

## Core Security Controls
1. **Strict Multi-Tenant Isolation (RLS)**:
   - Every table in `public` has Row Level Security enabled (`20261230000002_rls_policies.sql`).
   - Ownership is keyed exclusively by `auth.uid()` (UUID), never by email.
   - Child tables (`playlist_items`, `video_progress`, `document_progress`, `notes`, `highlights`, `annotations`, `bookmarks`, `ai_messages`) verify ownership of their parent records in RLS `WITH CHECK` policies.
2. **Server-Only Credentials**:
   - `GEMINI_API_KEY` was **removed** from frontend `VITE_*` code. All AI calls execute inside the authenticated `ai-study` Supabase Edge Function.
   - Google OAuth client secrets and `TOKEN_ENCRYPTION_KEY` live exclusively in Supabase Edge Function secrets.
   - Google refresh/access tokens are encrypted with **AES-256-GCM** in `public.youtube_oauth_tokens`, which has all permissions revoked from `anon` and `authenticated` roles.
3. **Private Cloud Storage**:
   - `documents` (50 MB PDF/TXT) and `avatars` (5 MB images) are private buckets.
   - Storage RLS enforces path prefix `<auth.uid()>/...`. Files are accessed via short-lived signed URLs.
4. **OAuth Protections**:
   - Separate user consent for Google Sign-In vs. YouTube read-only (`youtube.readonly`).
   - Cryptographic random CSRF `state` stored in `public.oauth_states` with 10-minute expiration and single-use deletion.
   - Strict redirect origin allowlisting via `ALLOWED_ORIGINS`.
5. **AI Safety & Rate Limiting**:
   - Per-user hourly rate limiting (`40 requests/hour`) logged in `ai_usage_logs`.
   - Prompt size cap (`36,000 chars`) and 30s request timeout.
   - System prompt treats uploaded documents strictly as untrusted reference material to mitigate prompt injection.
6. **Account Deletion**:
   - Requires explicit `"DELETE"` confirmation in `delete-account` Edge Function.
   - Best-effort revokes Google OAuth refresh token, deletes private Storage files under `<uid>/`, and deletes the `auth.users` row (cascading all database rows).
7. **HTTP Security Headers (`vercel.json`)**:
   - `X-Content-Type-Options: nosniff`
   - `X-Frame-Options: DENY`
   - `Referrer-Policy: strict-origin-when-cross-origin`
   - `Content-Security-Policy` tailored for YouTube embeds, Google Fonts, KaTeX, and Supabase.

## Secret Rotation Checklist
If you previously placed a `VITE_GEMINI_API_KEY` or unrestricted `VITE_YOUTUBE_API_KEY` in a deployed frontend bundle or committed `.env`:
1. Rotate the key immediately in Google AI Studio / Google Cloud Console.
2. Move Gemini to Supabase Edge Function secrets (`GEMINI_API_KEY`).
3. Restrict any public `VITE_YOUTUBE_API_KEY` by HTTP referrer (`https://mate-six-cyan.vercel.app/*` and `http://localhost:5173/*`) and restrict API scope to **YouTube Data API v3**.
