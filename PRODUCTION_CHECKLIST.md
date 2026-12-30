# M.A.T.E. — Production Readiness Checklist

## Infrastructure & Secrets
- [ ] Supabase project created and `npx supabase db push` applied all 3 migrations
- [ ] Private Storage buckets `documents` and `avatars` verified (`public = false`)
- [ ] `TOKEN_ENCRYPTION_KEY`, `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`, `GEMINI_API_KEY`, `ALLOWED_ORIGINS` set in Supabase Edge Function secrets
- [ ] All 4 Edge Functions deployed (`youtube-oauth`, `youtube-sync`, `ai-study`, `delete-account`)
- [ ] Vercel env vars configured (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` only — no private secrets)
- [ ] Rotate any previously exposed client-side `VITE_GEMINI_API_KEY` or unrestricted `VITE_YOUTUBE_API_KEY`

## OAuth & Legal
- [ ] Google OAuth consent screen configured with `https://www.googleapis.com/auth/youtube.readonly`
- [ ] Authorized redirect URIs match Supabase Auth & `youtube-oauth` Edge Function exactly
- [ ] `/privacy` and `/terms` reviewed for accuracy
- [ ] Google OAuth app verification submitted for public launch

## QA & Launch
- [ ] Two-user RLS & Storage isolation test passed
- [ ] Real Google login, logout, session renewal, and protected route redirects verified
- [ ] Account deletion tested end-to-end (revokes token, removes files, cascades DB rows)
- [ ] `npm run build` succeeds with zero TypeScript errors
- [ ] Nested route refresh verified on `https://mate-six-cyan.vercel.app/`
