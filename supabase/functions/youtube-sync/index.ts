import { getCorsHeaders, jsonResponse } from '../_shared/cors.ts';
import { decryptSecret, encryptSecret } from '../_shared/crypto.ts';
import { getAdminClient, getAuthenticatedUser } from '../_shared/supabase.ts';

function parseIsoDuration(iso: string): number {
  const m = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!m) return 0;
  return Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0);
}

async function getValidAccessToken(userId: string): Promise<string> {
  const admin = getAdminClient();
  const { data: row } = await admin
    .from('youtube_oauth_tokens')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (!row) throw new Error('YOUTUBE_NOT_CONNECTED');

  if (
    row.encrypted_access_token &&
    row.access_token_expires_at &&
    new Date(row.access_token_expires_at).getTime() > Date.now() + 60_000
  ) {
    return decryptSecret(row.encrypted_access_token);
  }

  const refreshToken = await decryptSecret(row.encrypted_refresh_token);
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: Deno.env.get('GOOGLE_OAUTH_CLIENT_ID') ?? '',
      client_secret: Deno.env.get('GOOGLE_OAUTH_CLIENT_SECRET') ?? '',
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    }),
  });

  if (!res.ok) {
    await admin
      .from('youtube_connections')
      .update({ status: 'expired', last_error: 'Token refresh failed. Please reconnect YouTube.' })
      .eq('user_id', userId);
    throw new Error('TOKEN_EXPIRED');
  }

  const data = await res.json();
  const nextAccess = data.access_token as string;
  await admin
    .from('youtube_oauth_tokens')
    .update({
      encrypted_access_token: await encryptSecret(nextAccess),
      access_token_expires_at: new Date(Date.now() + Number(data.expires_in ?? 3600) * 1000).toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('user_id', userId);

  return nextAccess;
}

async function ytFetchAllPages<T>(baseUrl: string, token: string): Promise<T[]> {
  const results: T[] = [];
  let pageToken = '';
  for (let page = 0; page < 20; page++) {
    const url = new URL(baseUrl);
    url.searchParams.set('maxResults', '50');
    if (pageToken) url.searchParams.set('pageToken', pageToken);

    const res = await fetch(url.toString(), {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      throw new Error(`YouTube API error (${res.status})`);
    }
    const json = await res.json();
    if (Array.isArray(json.items)) results.push(...json.items);
    if (!json.nextPageToken) break;
    pageToken = json.nextPageToken;
  }
  return results;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: getCorsHeaders(req) });
  }

  const user = await getAuthenticatedUser(req);
  if (!user) return jsonResponse(req, { error: 'Unauthorized' }, 401);

  const body = await req.json().catch(() => ({}));
  const mode = body.mode ?? 'list'; // 'list' | 'sync_playlist'
  const playlistIdToSync = typeof body.playlistId === 'string' ? body.playlistId : undefined;

  try {
    const accessToken = await getValidAccessToken(user.id);
    const admin = getAdminClient();

    if (mode === 'list') {
      const playlists = await ytFetchAllPages<{
        id: string;
        snippet: {
          title: string;
          description?: string;
          channelTitle?: string;
          thumbnails?: { medium?: { url: string }; high?: { url: string }; default?: { url: string } };
        };
        contentDetails?: { itemCount?: number };
      }>('https://www.googleapis.com/youtube/v3/playlists?part=snippet,contentDetails&mine=true', accessToken);

      return jsonResponse(req, {
        playlists: playlists.map((p) => ({
          youtubePlaylistId: p.id,
          title: p.snippet.title,
          description: p.snippet.description ?? '',
          channelName: p.snippet.channelTitle ?? '',
          thumbnailUrl:
            p.snippet.thumbnails?.high?.url ||
            p.snippet.thumbnails?.medium?.url ||
            p.snippet.thumbnails?.default?.url ||
            null,
          videoCount: p.contentDetails?.itemCount ?? 0,
        })),
      });
    }

    if (mode === 'sync_playlist' && playlistIdToSync) {
      // Full pagination (>50 videos supported!)
      const rawItems = await ytFetchAllPages<{
        snippet: {
          title: string;
          description?: string;
          channelTitle?: string;
          videoOwnerChannelTitle?: string;
          position: number;
          resourceId?: { videoId?: string };
          thumbnails?: { medium?: { url: string }; high?: { url: string }; default?: { url: string } };
        };
      }>(
        `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&playlistId=${encodeURIComponent(playlistIdToSync)}`,
        accessToken
      );

      // Fetch playlist header metadata
      const plRes = await fetch(
        `https://www.googleapis.com/youtube/v3/playlists?part=snippet&id=${encodeURIComponent(playlistIdToSync)}`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      const plJson = plRes.ok ? await plRes.json() : { items: [] };
      const plHeader = plJson.items?.[0];

      // Batch videos.list in groups of 50 for durations & embeddable status
      const videoIds = rawItems
        .map((i) => i.snippet.resourceId?.videoId)
        .filter((v): v is string => Boolean(v));
      const videoMeta = new Map<string, { duration: number; embeddable: boolean; privacyStatus: string }>();

      for (let i = 0; i < videoIds.length; i += 50) {
        const chunk = videoIds.slice(i, i + 50);
        const vRes = await fetch(
          `https://www.googleapis.com/youtube/v3/videos?part=contentDetails,status&id=${encodeURIComponent(chunk.join(','))}`,
          { headers: { Authorization: `Bearer ${accessToken}` } }
        );
        if (!vRes.ok) continue;
        const vJson = await vRes.json();
        for (const v of vJson.items ?? []) {
          videoMeta.set(v.id, {
            duration: parseIsoDuration(v.contentDetails?.duration ?? 'PT0S'),
            embeddable: v.status?.embeddable ?? true,
            privacyStatus: v.status?.privacyStatus ?? 'public',
          });
        }
      }

      // Upsert playlist record idempotently
      const totalDuration = Array.from(videoMeta.values()).reduce((s, v) => s + v.duration, 0);
      const { data: upsertedPl, error: plErr } = await admin
        .from('playlists')
        .upsert(
          {
            user_id: user.id,
            source: 'youtube_oauth',
            kind: 'playlist',
            youtube_playlist_id: playlistIdToSync,
            title: plHeader?.snippet?.title ?? 'Imported YouTube Playlist',
            channel_name: plHeader?.snippet?.channelTitle ?? '',
            description: plHeader?.snippet?.description ?? '',
            thumbnail_url:
              plHeader?.snippet?.thumbnails?.high?.url ||
              plHeader?.snippet?.thumbnails?.medium?.url ||
              null,
            video_count: rawItems.length,
            total_duration_seconds: totalDuration,
            last_synced_at: new Date().toISOString(),
          },
          { onConflict: 'user_id,youtube_playlist_id' }
        )
        .select('id')
        .single();

      if (plErr || !upsertedPl) throw plErr ?? new Error('Failed to save playlist');

      let syncedCount = 0;
      const seenVideoDbIds: string[] = [];

      for (const item of rawItems) {
        const ytVid = item.snippet.resourceId?.videoId;
        if (!ytVid) continue;
        const meta = videoMeta.get(ytVid);
        const availability =
          item.snippet.title === 'Private video'
            ? 'private'
            : item.snippet.title === 'Deleted video'
              ? 'deleted'
              : meta?.privacyStatus === 'unlisted'
                ? 'unlisted'
                : 'public';

        const { data: vRow } = await admin
          .from('videos')
          .upsert(
            {
              user_id: user.id,
              youtube_video_id: ytVid,
              title: item.snippet.title,
              channel_name: item.snippet.videoOwnerChannelTitle ?? item.snippet.channelTitle ?? '',
              description: item.snippet.description ?? '',
              thumbnail_url:
                item.snippet.thumbnails?.high?.url ||
                item.snippet.thumbnails?.medium?.url ||
                `https://i.ytimg.com/vi/${ytVid}/hqdefault.jpg`,
              duration_seconds: meta?.duration ?? 0,
              availability,
              embeddable: meta?.embeddable ?? true,
              fetched_at: new Date().toISOString(),
            },
            { onConflict: 'user_id,youtube_video_id' }
          )
          .select('id')
          .single();

        if (!vRow) continue;
        seenVideoDbIds.push(vRow.id);
        await admin.from('playlist_items').upsert(
          {
            user_id: user.id,
            playlist_id: upsertedPl.id,
            video_id: vRow.id,
            position: item.snippet.position ?? syncedCount,
            is_removed: false,
          },
          { onConflict: 'playlist_id,video_id' }
        );
        syncedCount++;
      }

      // Soft-mark removed items so user notes & progress are preserved
      if (seenVideoDbIds.length > 0) {
        await admin
          .from('playlist_items')
          .update({ is_removed: true })
          .eq('playlist_id', upsertedPl.id)
          .not('video_id', 'in', `(${seenVideoDbIds.join(',')})`);
      }

      await admin
        .from('youtube_connections')
        .update({ last_synced_at: new Date().toISOString(), last_error: null, status: 'connected' })
        .eq('user_id', user.id);

      return jsonResponse(req, { playlistId: upsertedPl.id, syncedCount });
    }

    return jsonResponse(req, { error: 'Invalid sync mode' }, 400);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Sync failed';
    return jsonResponse(req, { error: message }, message === 'YOUTUBE_NOT_CONNECTED' ? 404 : 500);
  }
});
