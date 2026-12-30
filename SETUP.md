# M.A.T.E. — Local & Backend Setup Guide

This guide walks through setting up the production backend (**Supabase + Google OAuth + YouTube Data API v3 + Gemini via Edge Functions**) for both local development (`http://localhost:5173`) and production (`https://mate-six-cyan.vercel.app`).

---

## 1. Prerequisites
- Node.js 18+ and npm
- A [Supabase](https://supabase.com) account & CLI (`npm install -g supabase` or `npx supabase`)
- A [Google Cloud Console](https://console.cloud.google.com/) project
- A [Google AI Studio](https://aistudio.google.com/apikey) Gemini API key

## 2. Frontend Setup
```bash
npm install
cp .env.example .env
```
Populate the public frontend values in `.env`:
```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

## 3. Supabase Database & Storage Setup
1. Create a new project in Supabase Dashboard.
2. Link your local repo and apply the migrations:
```bash
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push
```
This applies:
- `supabase/migrations/20261230000001_initial_schema.sql` (23 tables, indexes, constraints, `handle_new_user` trigger)
- `supabase/migrations/20261230000002_rls_policies.sql` (strict RLS on every table; private token store locked down)
- `supabase/migrations/20261230000003_storage_buckets.sql` (private `documents` and `avatars` buckets with `<uid>/...` policies)

## 4. Google Cloud Console Configuration
1. Open [Google Cloud Console](https://console.cloud.google.com/) and create/select a project.
2. Go to **APIs & Services → Library** and enable **YouTube Data API v3**.
3. Go to **APIs & Services → OAuth consent screen**:
   - Choose **External**
   - Add app name (`M.A.T.E.`), support email, and privacy/terms URLs (`https://mate-six-cyan.vercel.app/privacy`, `/terms`)
   - Add scope `https://www.googleapis.com/auth/youtube.readonly` (for YouTube playlist sync)
   - Add test users while in Testing mode.
4. Go to **APIs & Services → Credentials → Create Credentials → OAuth client ID → Web application**:
   - **Authorized JavaScript origins**:
     - `http://localhost:5173`
     - `https://mate-six-cyan.vercel.app`
   - **Authorized redirect URIs**:
     - `https://YOUR_PROJECT_REF.supabase.co/auth/v1/callback` *(Supabase Google Auth)*
     - `https://YOUR_PROJECT_REF.supabase.co/functions/v1/youtube-oauth?action=callback` *(YouTube OAuth Edge Function)*

## 5. Enable Google Auth in Supabase
1. Go to **Supabase Dashboard → Authentication → Providers → Google**.
2. Toggle **Enabled** and paste your Google OAuth **Client ID** and **Client Secret**.
3. Under **Authentication → URL Configuration**:
   - **Site URL**: `https://mate-six-cyan.vercel.app`
   - **Redirect URLs**:
     - `http://localhost:5173/auth/callback`
     - `https://mate-six-cyan.vercel.app/auth/callback`

## 6. Set Edge Function Secrets & Deploy
Generate a 32-byte encryption key for YouTube refresh tokens:
```bash
openssl rand -base64 32
```
Set secrets (never commit or expose in `.env`!):
```bash
npx supabase secrets set \
  GOOGLE_OAUTH_CLIENT_ID="YOUR_CLIENT_ID" \
  GOOGLE_OAUTH_CLIENT_SECRET="YOUR_CLIENT_SECRET" \
  YOUTUBE_OAUTH_REDIRECT_URI="https://YOUR_PROJECT_REF.supabase.co/functions/v1/youtube-oauth?action=callback" \
  TOKEN_ENCRYPTION_KEY="YOUR_BASE64_32_BYTE_KEY" \
  GEMINI_API_KEY="YOUR_GEMINI_KEY" \
  GEMINI_MODEL="gemini-2.0-flash" \
  ALLOWED_ORIGINS="http://localhost:5173,https://mate-six-cyan.vercel.app"
```
Deploy all four Edge Functions:
```bash
npx supabase functions deploy youtube-oauth --no-verify-jwt
npx supabase functions deploy youtube-sync
npx supabase functions deploy ai-study
npx supabase functions deploy delete-account
```
*(Only `youtube-oauth` uses `--no-verify-jwt` because Google redirects directly to `?action=callback`; internal actions inside it explicitly verify the user's JWT.)*

## 7. Run Locally
```bash
npm run dev
```
Open `http://localhost:5173`.
