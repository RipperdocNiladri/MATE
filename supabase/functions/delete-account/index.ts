import { getCorsHeaders, jsonResponse } from '../_shared/cors.ts';
import { decryptSecret } from '../_shared/crypto.ts';
import { getAdminClient, getAuthenticatedUser } from '../_shared/supabase.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: getCorsHeaders(req) });
  }
  if (req.method !== 'POST') {
    return jsonResponse(req, { error: 'Method not allowed' }, 405);
  }

  const user = await getAuthenticatedUser(req);
  if (!user) return jsonResponse(req, { error: 'Unauthorized' }, 401);

  const body = await req.json().catch(() => ({}));
  if (body.confirm !== 'DELETE') {
    return jsonResponse(req, { error: 'Explicit confirmation ("DELETE") is required.' }, 400);
  }

  const admin = getAdminClient();

  try {
    // 1. Revoke YouTube OAuth token if present
    const { data: tokenRow } = await admin
      .from('youtube_oauth_tokens')
      .select('encrypted_refresh_token')
      .eq('user_id', user.id)
      .maybeSingle();

    if (tokenRow?.encrypted_refresh_token) {
      try {
        const refresh = await decryptSecret(tokenRow.encrypted_refresh_token);
        await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(refresh)}`, { method: 'POST' });
      } catch {
        // Best-effort revocation
      }
    }

    // 2. Delete all user files in private buckets
    for (const bucket of ['documents', 'avatars']) {
      const { data: objects } = await admin.storage.from(bucket).list(user.id, { limit: 1000 });
      if (objects && objects.length > 0) {
        const paths = objects.map((obj) => `${user.id}/${obj.name}`);
        await admin.storage.from(bucket).remove(paths);
      }
    }

    // 3. Delete auth.users record (ON DELETE CASCADE removes profiles & all owned tables)
    const { error } = await admin.auth.admin.deleteUser(user.id);
    if (error) {
      return jsonResponse(req, { error: 'Failed to delete account. Please retry.' }, 500);
    }

    return jsonResponse(req, { deleted: true });
  } catch {
    return jsonResponse(req, { error: 'Incomplete deletion; please retry.' }, 500);
  }
});
