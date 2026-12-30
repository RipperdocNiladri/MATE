import { supabase } from '../lib/supabase';

export interface YouTubeConnectionRecord {
  id: string;
  user_id: string;
  channel_id: string;
  channel_title: string;
  channel_thumbnail: string | null;
  status: 'connected' | 'expired' | 'revoked' | 'error';
  scope: string;
  last_synced_at: string | null;
  last_error: string | null;
}

export interface RemoteYouTubePlaylist {
  youtubePlaylistId: string;
  title: string;
  description: string;
  channelName: string;
  thumbnailUrl: string | null;
  videoCount: number;
}

export async function fetchYouTubeConnection(userId: string): Promise<YouTubeConnectionRecord | null> {
  if (!supabase) return null;
  const { data } = await supabase
    .from('youtube_connections')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();
  return (data as YouTubeConnectionRecord) ?? null;
}

export async function startYouTubeOAuth(redirectTo = `${window.location.origin}/settings`): Promise<string> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.functions.invoke('youtube-oauth?action=start', {
    body: { redirectTo },
  });
  if (error || !data?.authUrl) {
    throw new Error(error?.message || data?.error || 'Could not initiate YouTube authorization.');
  }
  return data.authUrl as string;
}

export async function disconnectYouTubeAccount(): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.functions.invoke('youtube-oauth?action=disconnect', {
    method: 'DELETE',
  });
  if (error) throw error;
}

export async function listConnectedYouTubePlaylists(): Promise<RemoteYouTubePlaylist[]> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.functions.invoke('youtube-sync', {
    body: { mode: 'list' },
  });
  if (error) throw error;
  return (data?.playlists as RemoteYouTubePlaylist[]) ?? [];
}

export async function syncYouTubePlaylist(youtubePlaylistId: string): Promise<{ playlistId: string; syncedCount: number }> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.functions.invoke('youtube-sync', {
    body: { mode: 'sync_playlist', playlistId: youtubePlaylistId },
  });
  if (error) throw error;
  return data as { playlistId: string; syncedCount: number };
}
