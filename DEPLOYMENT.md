# M.A.T.E. — Production Deployment Guide (Vercel + Supabase)

Production domain: **https://mate-six-cyan.vercel.app/**

## 1. Deploy Backend (Supabase)
1. Apply all migrations in `supabase/migrations/` with `npx supabase db push`.
2. Verify **private** buckets `documents` and `avatars` exist in **Supabase → Storage**.
3. Set all server-only secrets (`GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`, `YOUTUBE_OAUTH_REDIRECT_URI`, `TOKEN_ENCRYPTION_KEY`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `ALLOWED_ORIGINS`).
4. Deploy Edge Functions (`youtube-oauth`, `youtube-sync`, `ai-study`, `delete-account`).

## 2. Deploy Frontend (Vercel)
1. Connect the GitHub repository `RipperdocNiladri/MATE` to Vercel.
2. Build settings:
   - Framework Preset: **Vite**
   - Build Command: `npm run build`
   - Output Directory: `dist`
3. Add **Vercel Environment Variables** (only `VITE_*` public values!):
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_YOUTUBE_API_KEY` *(optional, HTTP referrer-restricted to `https://mate-six-cyan.vercel.app/*`)*
4. `vercel.json` is already configured with:
   - SPA catch-all rewrite so nested routes (`/dashboard`, `/reader/:id`, `/learn/:p/:v`, `/auth/callback`) never 404 on refresh.
   - Security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, and a YouTube/Supabase-compatible `Content-Security-Policy`).

## 3. Google OAuth Verification (Before Public Launch)
Because M.A.T.E. requests `https://www.googleapis.com/auth/youtube.readonly` (a sensitive Google scope), Google requires OAuth App Verification before removing the "unverified app" warning for external users:
1. Verify ownership of `mate-six-cyan.vercel.app` in Google Search Console.
2. Ensure `/privacy` and `/terms` are publicly accessible and describe Google/YouTube data usage and deletion accurately.
3. Submit the OAuth consent screen with a short screen-recording demonstrating the Connect YouTube flow and playlist sync.
