import { getCorsHeaders, isAllowedRedirect, jsonResponse } from '../_shared/cors.ts';
import { decryptSecret, encryptSecret } from '../_shared/crypto.ts';
import { getAdminClient, getAuthenticatedUser } from '../_shared/supabase.ts';

const YOUTUBE_SCOPE = 'https://www.googleapis.com/auth/youtube.readonly';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: getCorsHeaders(req) });
  }

  const url = new URL(req.url);
  const clientId = Deno.env.get('GOOGLE_OAUTH_CLIENT_ID') ?? '';
  const clientSecret = Deno.env.get('GOOGLE_OAUTH_CLIENT_SECRET') ?? '';
  const callbackUrl = Deno.env.get('YOUTUBE_OAUTH_REDIRECT_URI') ?? `${url.origin}/functions/v1/youtube-oauth?action=callback`;
  const action = url.searchParams.get('action') ?? 'start';

  // 1. OAuth Callback (browser redirect from Google)
  if (req.method === 'GET' && action === 'callback') {
    const code = url.searchParams.get('code');
    const state = url.searchParams.get('state');
    const oauthErr = url.searchParams.get('error');
    const admin = getAdminClient();

    if (!state) {
      return new Response('Missing OAuth state parameter.', { status: 400 });
    }

    const { data: stateRow } = await admin
      .from('oauth_states')
      .select('*')
      .eq('state', state)
      .maybeSingle();

    await admin.from('oauth_states').delete().eq('state', state);

    if (!stateRow || new Date(stateRow.expires_at).getTime() < Date.now()) {
      return new Response('OAuth session expired or invalid state.', { status: 400 });
    }

    const returnTo = isAllowedRedirect(stateRow.redirect_to)
      ? stateRow.redirect_to
      : 'https://mate-six-cyan.vercel.app/settings';

    if (oauthErr || !code) {
      return Response.redirect(`${returnTo}?youtube=denied`, 302);
    }

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: callbackUrl,
        grant_type: 'authorization_code',
      }),
    });

    if (!tokenRes.ok) {
      return Response.redirect(`${returnTo}?youtube=error`, 302);
    }

    const tokens = await tokenRes.json();
    const accessToken = tokens.access_token as string;
    const refreshToken = tokens.refresh_token as string | undefined;
    const expiresIn = Number(tokens.expires_in ?? 3600);

    // Fetch user's YouTube channel metadata
    const chRes = await fetch(
      'https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true',
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    const chData = chRes.ok ? await chRes.json() : { items: [] };
    const channel = chData.items?.[0];

    const encAccess = await encryptSecret(accessToken);
    const encRefresh = refreshToken ? await encryptSecret(refreshToken) : undefined;

    if (encRefresh) {
      await admin.from('youtube_oauth_tokens').upsert({
        user_id: stateRow.user_id,
        encrypted_refresh_token: encRefresh,
        encrypted_access_token: encAccess,
        access_token_expires_at: new Date(Date.now() + expiresIn * 1000).toISOString(),
        updated_at: new Date().toISOString(),
      });
    }

    await admin.from('youtube_connections').upsert({
      user_id: stateRow.user_id,
      channel_id: channel?.id ?? 'unknown',
      channel_title: channel?.snippet?.title ?? 'Connected YouTube Channel',
      channel_thumbnail: channel?.snippet?.thumbnails?.default?.url ?? null,
      status: 'connected',
      scope: YOUTUBE_SCOPE,
      last_error: null,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'user_id' });

    return Response.redirect(`${returnTo}?youtube=connected`, 302);
  }

  // All other actions require an authenticated M.A.T.E. session
  const user = await getAuthenticatedUser(req);
  if (!user) {
    return jsonResponse(req, { error: 'Unauthorized' }, 401);
  }

  // 2. Start YouTube OAuth consent flow
  if (req.method === 'POST' && action === 'start') {
    if (!clientId || !clientSecret) {
      return jsonResponse(req, { error: 'Google OAuth credentials are not configured on the server.' }, 503);
    }
    const body = await req.json().catch(() => ({}));
    const redirectTo = typeof body.redirectTo === 'string' && isAllowedRedirect(body.redirectTo)
      ? body.redirectTo
      : 'https://mate-six-cyan.vercel.app/settings';

    const state = crypto.randomUUID().replace(/-/g, '') + crypto.randomUUID().replace(/-/g, '');
    const admin = getAdminClient();
    await admin.from('oauth_states').insert({
      state,
      user_id: user.id,
      redirect_to: redirectTo,
      expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
    });

    const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    authUrl.searchParams.set('client_id', clientId);
    authUrl.searchParams.set('redirect_uri', callbackUrl);
    authUrl.searchParams.set('response_type', 'code');
    authUrl.searchParams.set('scope', YOUTUBE_SCOPE);
    authUrl.searchParams.set('access_type', 'offline');
    authUrl.searchParams.set('prompt', 'consent');
    authUrl.searchParams.set('state', state);

    return jsonResponse(req, { authUrl: authUrl.toString() });
  }

  // 3. Disconnect & revoke YouTube access (preserves user notes/progress)
  if (req.method === 'DELETE' || action === 'disconnect') {
    const admin = getAdminClient();
    const { data: tokenRow } = await admin
      .from('youtube_oauth_tokens')
      .select('encrypted_refresh_token')
      .eq('user_id', user.id)
      .maybeSingle();

    if (tokenRow?.encrypted_refresh_token) {
      try {
        const refresh = await decryptSecret(tokenRow.encrypted_refresh_token);
        await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(refresh)}`, {
          method: 'POST',
        });
      } catch {
        // Best-effort revocation
      }
    }

    await admin.from('youtube_oauth_tokens').delete().eq('user_id', user.id);
    await admin.from('youtube_connections').delete().eq('user_id', user.id);
    return jsonResponse(req, { disconnected: true });
  }

  return jsonResponse(req, { error: 'Unsupported action' }, 400);
});
