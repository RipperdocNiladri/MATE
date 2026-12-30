# M.A.T.E. — Testing & Quality Assurance Guide

## Static Checks & Production Build
```bash
npx tsc --noEmit
npm run build
```

## Critical User Journeys to Verify (Staging / Production)
1. **Google Auth & Onboarding**: New user clicks *Continue with Google* → redirected to `/auth/callback` → `profiles` row created → routed to `/onboarding` → empty clean workspace (no demo data).
2. **Returning User & Session Persistence**: Refresh `/dashboard`, `/documents`, `/reader/:id` → no 404, session persists, private routes redirect unauthenticated users to `/login`.
3. **Two-User RLS Isolation Test**:
   - Sign in as **User A**, create a subject, playlist, document, and note.
   - Sign in as **User B** (incognito or second session).
   - Confirm User B cannot `SELECT`, `UPDATE`, or `DELETE` any of User A's records or download User A's file path in Supabase Storage (`documents/<userA_id>/...`).
4. **YouTube OAuth & >50 Video Sync**:
   - Connect YouTube (`youtube.readonly`), verify channel name/avatar appears in Settings.
   - Test OAuth denial (`?youtube=denied`).
   - Sync a playlist with >50 videos and verify pagination via `nextPageToken`.
   - Re-sync after adding a video and confirm notes/progress remain intact.
   - Disconnect YouTube and verify independent notes & progress remain intact.
5. **Cloud Document Upload & Reader**:
   - Upload valid multi-page PDF, scanned PDF (notice shown), TXT file, invalid file type (rejected), and >50 MB file (rejected).
   - Reopen on another device/session via signed URL and verify last-read page, highlights, bookmarks, and notes persist.
6. **AI Backend & Graceful Failure**:
   - With `GEMINI_API_KEY` unset on Edge Function, verify Reader still works cleanly with an honest unavailable message.
   - Verify no `GEMINI_API_KEY` appears in the built `dist/` bundle.
7. **Account Deletion**:
   - Confirm deletion requires explicit `"DELETE"` confirmation, deletes private Storage files, revokes YouTube token, and removes `auth.users` + cascaded rows.
8. **Responsive Layout**: Test desktop (`1440px`), tablet (`768px`), and mobile (`375px`) with zero horizontal overflow.

## Verification Status in This Branch
- **Verified**: `tsc -b && vite build` production build, static security audit confirming no `VITE_GEMINI_API_KEY` in client code.
- **Requires Live Credentials / Supabase Project**: Live Google OAuth callback, real YouTube OAuth token exchange & >50 video sync, live RLS two-user test, live Storage signed URL test, live Gemini Edge Function test, and Playwright E2E suite.
