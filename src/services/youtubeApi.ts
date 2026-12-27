import { Lecture, Playlist } from '../types';

export interface ParsedYouTubeUrl {
  valid: boolean;
  kind?: 'playlist' | 'video';
  videoId?: string;
  playlistId?: string;
}

export interface FetchedYouTubeResult {
  kind: 'playlist' | 'video';
  title: string;
  channelName: string;
  description: string;
  thumbnail: string;
  totalDurationLabel: string;
  youtubePlaylistId?: string;
  youtubeVideoId?: string;
  lectures: Omit<Lecture, 'id' | 'playlistId' | 'moduleId'>[];
  source: 'api' | 'oembed' | 'direct-embed';
}

const API_KEY = (import.meta.env.VITE_YOUTUBE_API_KEY as string | undefined)?.trim() ?? '';

export function hasYouTubeApiKey(): boolean {
  return API_KEY.length > 10;
}

export function parseYouTubeUrl(rawUrl: string): ParsedYouTubeUrl {
  const trimmed = rawUrl.trim();
  if (!trimmed) return { valid: false };
  try {
    const parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    const host = parsed.hostname.replace(/^www\./, '').replace(/^m\./, '');
    if (host !== 'youtube.com' && host !== 'youtu.be' && host !== 'music.youtube.com') {
      return { valid: false };
    }
    const listId = parsed.searchParams.get('list') ?? undefined;
    let videoId = parsed.searchParams.get('v') ?? undefined;

    if (!videoId && host === 'youtu.be') {
      videoId = parsed.pathname.replace(/^\//, '').split('/')[0] || undefined;
    }
    if (!videoId && parsed.pathname.startsWith('/shorts/')) {
      videoId = parsed.pathname.split('/')[2] || undefined;
    }
    if (!videoId && parsed.pathname.startsWith('/embed/')) {
      videoId = parsed.pathname.split('/')[2] || undefined;
    }

    if (listId) {
      return { valid: true, kind: 'playlist', playlistId: listId, videoId };
    }
    if (videoId && videoId.length >= 6) {
      return { valid: true, kind: 'video', videoId };
    }
    return { valid: false };
  } catch {
    return { valid: false };
  }
}

export function parseIsoDuration(iso: string): number {
  const match = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return 0;
  const h = Number(match[1] ?? 0);
  const m = Number(match[2] ?? 0);
  const s = Number(match[3] ?? 0);
  return h * 3600 + m * 60 + s;
}

export function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function formatTotalDuration(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m} min`;
  return formatDuration(total);
}

function pickThumbnail(thumbnails: Record<string, { url: string }> | undefined, fallbackId?: string): string {
  return (
    thumbnails?.maxres?.url ||
    thumbnails?.standard?.url ||
    thumbnails?.high?.url ||
    thumbnails?.medium?.url ||
    thumbnails?.default?.url ||
    (fallbackId ? `https://i.ytimg.com/vi/${fallbackId}/hqdefault.jpg` : '/images/wave-sage.png')
  );
}

export async function fetchYouTubeMetadata(rawUrl: string): Promise<FetchedYouTubeResult> {
  const parsed = parseYouTubeUrl(rawUrl);
  if (!parsed.valid) {
    throw new Error('INVALID_URL');
  }

  // 1. If user has configured VITE_YOUTUBE_API_KEY, use real YouTube Data API v3
  if (hasYouTubeApiKey()) {
    if (parsed.kind === 'video' && parsed.videoId) {
      const res = await fetch(
        `https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails&id=${encodeURIComponent(
          parsed.videoId
        )}&key=${encodeURIComponent(API_KEY)}`
      );
      if (!res.ok) throw new Error('API_ERROR');
      const data = await res.json();
      const item = data.items?.[0];
      if (!item) throw new Error('UNAVAILABLE');

      const durationSec = parseIsoDuration(item.contentDetails?.duration ?? 'PT0S');
      const thumb = pickThumbnail(item.snippet?.thumbnails, parsed.videoId);
      const durationLabel = durationSec > 0 ? formatDuration(durationSec) : 'YouTube';

      return {
        kind: 'video',
        title: item.snippet?.title ?? 'YouTube Lecture',
        channelName: item.snippet?.channelTitle ?? 'YouTube',
        description: item.snippet?.description ?? 'Imported from YouTube.',
        thumbnail: thumb,
        totalDurationLabel: durationLabel,
        youtubeVideoId: parsed.videoId,
        source: 'api',
        lectures: [
          {
            number: 1,
            title: item.snippet?.title ?? 'YouTube Lecture',
            durationSec: durationSec || 600,
            durationLabel,
            watchedSec: 0,
            completed: false,
            thumbnail: thumb,
            description: item.snippet?.description ?? '',
            youtubeVideoId: parsed.videoId,
          },
        ],
      };
    }

    if (parsed.kind === 'playlist' && parsed.playlistId) {
      const [plRes, itemsRes] = await Promise.all([
        fetch(
          `https://www.googleapis.com/youtube/v3/playlists?part=snippet&id=${encodeURIComponent(
            parsed.playlistId
          )}&key=${encodeURIComponent(API_KEY)}`
        ),
        fetch(
          `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&maxResults=50&playlistId=${encodeURIComponent(
            parsed.playlistId
          )}&key=${encodeURIComponent(API_KEY)}`
        ),
      ]);
      if (!plRes.ok || !itemsRes.ok) throw new Error('API_ERROR');
      const plData = await plRes.json();
      const itemsData = await itemsRes.json();
      const plItem = plData.items?.[0];
      const rawItems: Array<{
        snippet: {
          title: string;
          description: string;
          channelTitle?: string;
          videoOwnerChannelTitle?: string;
          position: number;
          resourceId: { videoId: string };
          thumbnails?: Record<string, { url: string }>;
        };
      }> = (itemsData.items ?? []).filter(
        (it: { snippet?: { title?: string } }) =>
          it.snippet?.title !== 'Private video' && it.snippet?.title !== 'Deleted video'
      );

      if (!plItem && rawItems.length === 0) {
        throw new Error('PRIVATE_OR_EMPTY');
      }

      // Fetch exact durations for playlist items
      const ids = rawItems.map((i) => i.snippet.resourceId.videoId).filter(Boolean);
      const durationMap: Record<string, number> = {};
      if (ids.length > 0) {
        const vRes = await fetch(
          `https://www.googleapis.com/youtube/v3/videos?part=contentDetails&id=${encodeURIComponent(
            ids.join(',')
          )}&key=${encodeURIComponent(API_KEY)}`
        );
        if (vRes.ok) {
          const vData = await vRes.json();
          for (const v of vData.items ?? []) {
            durationMap[v.id] = parseIsoDuration(v.contentDetails?.duration ?? 'PT0S');
          }
        }
      }

      let totalSec = 0;
      const lectures = rawItems.map((item, idx) => {
        const vid = item.snippet.resourceId.videoId;
        const dur = durationMap[vid] ?? 0;
        totalSec += dur;
        return {
          number: idx + 1,
          title: item.snippet.title,
          durationSec: dur || 600,
          durationLabel: dur > 0 ? formatDuration(dur) : 'Video',
          watchedSec: 0,
          completed: false,
          thumbnail: pickThumbnail(item.snippet.thumbnails, vid),
          description: item.snippet.description ?? '',
          youtubeVideoId: vid,
        };
      });

      return {
        kind: 'playlist',
        title: plItem?.snippet?.title ?? 'Imported YouTube Playlist',
        channelName: plItem?.snippet?.channelTitle ?? rawItems[0]?.snippet?.videoOwnerChannelTitle ?? 'YouTube',
        description: plItem?.snippet?.description ?? 'Imported playlist from YouTube.',
        thumbnail: pickThumbnail(plItem?.snippet?.thumbnails, lectures[0]?.youtubeVideoId),
        totalDurationLabel: totalSec > 0 ? formatTotalDuration(totalSec) : `${lectures.length} lectures`,
        youtubePlaylistId: parsed.playlistId,
        source: 'api',
        lectures,
      };
    }
  }

  // 2. No API key configured: Single video via public YouTube oEmbed (no key required!)
  if (parsed.kind === 'video' && parsed.videoId) {
    const thumb = `https://i.ytimg.com/vi/${parsed.videoId}/hqdefault.jpg`;
    try {
      const oembedRes = await fetch(
        `https://www.youtube.com/oembed?url=${encodeURIComponent(
          `https://www.youtube.com/watch?v=${parsed.videoId}`
        )}&format=json`
      );
      if (oembedRes.ok) {
        const oembed = await oembedRes.json();
        return {
          kind: 'video',
          title: oembed.title ?? 'YouTube Video',
          channelName: oembed.author_name ?? 'YouTube',
          description: 'Imported directly from YouTube. Add VITE_YOUTUBE_API_KEY in .env to fetch full descriptions and durations.',
          thumbnail: oembed.thumbnail_url ?? thumb,
          totalDurationLabel: 'YouTube Video',
          youtubeVideoId: parsed.videoId,
          source: 'oembed',
          lectures: [
            {
              number: 1,
              title: oembed.title ?? 'YouTube Video',
              durationSec: 600,
              durationLabel: 'Live',
              watchedSec: 0,
              completed: false,
              thumbnail: oembed.thumbnail_url ?? thumb,
              description: 'Streaming live via YouTube embed.',
              youtubeVideoId: parsed.videoId,
            },
          ],
        };
      }
    } catch {
      // fall through to direct embed
    }

    return {
      kind: 'video',
      title: `YouTube Video (${parsed.videoId})`,
      channelName: 'YouTube',
      description: 'Streaming directly via YouTube embed. Add VITE_YOUTUBE_API_KEY in .env for full titles and durations.',
      thumbnail: thumb,
      totalDurationLabel: 'YouTube Video',
      youtubeVideoId: parsed.videoId,
      source: 'direct-embed',
      lectures: [
        {
          number: 1,
          title: `YouTube Video (${parsed.videoId})`,
          durationSec: 600,
          durationLabel: 'Live',
          watchedSec: 0,
          completed: false,
          thumbnail: thumb,
          description: 'Streaming live via YouTube embed.',
          youtubeVideoId: parsed.videoId,
        },
      ],
    };
  }

  // 3. No API key configured: Playlist via direct YouTube videoseries embed!
  if (parsed.kind === 'playlist' && parsed.playlistId) {
    const thumb = parsed.videoId
      ? `https://i.ytimg.com/vi/${parsed.videoId}/hqdefault.jpg`
      : '/images/wave-sage.png';
    return {
      kind: 'playlist',
      title: `YouTube Playlist (${parsed.playlistId.slice(0, 12)}…)`,
      channelName: 'YouTube',
      description:
        'Playing live using YouTube’s native playlist player. Add VITE_YOUTUBE_API_KEY in .env to fetch every individual lecture title, thumbnail, and duration.',
      thumbnail: thumb,
      totalDurationLabel: 'Playlist',
      youtubePlaylistId: parsed.playlistId,
      youtubeVideoId: parsed.videoId,
      source: 'direct-embed',
      lectures: [
        {
          number: 1,
          title: 'Play Full YouTube Playlist',
          durationSec: 1800,
          durationLabel: 'Playlist',
          watchedSec: 0,
          completed: false,
          thumbnail: thumb,
          description:
            'Use the playlist menu icon inside the YouTube player to browse all lectures, or add VITE_YOUTUBE_API_KEY in .env to list every lecture in the sidebar.',
          youtubeVideoId: parsed.videoId,
        },
      ],
    };
  }

  throw new Error('INVALID_URL');
}

export function buildPlaylistFromFetched(
  fetched: FetchedYouTubeResult,
  subjectId: string
): Playlist {
  const id = `yt-${Date.now()}`;
  const modId = `${id}-m1`;
  const lectures: Lecture[] = fetched.lectures.map((lec, idx) => ({
    ...lec,
    id: `${id}-l${idx + 1}`,
    playlistId: id,
    moduleId: modId,
  }));

  return {
    id,
    type: fetched.kind,
    title: fetched.title,
    channelName: fetched.channelName,
    subjectId,
    description: fetched.description,
    thumbnail: fetched.thumbnail,
    totalDurationLabel: fetched.totalDurationLabel,
    youtubePlaylistId: fetched.youtubePlaylistId,
    modules: [
      {
        id: modId,
        title:
          fetched.kind === 'video'
            ? 'Single Lecture'
            : `Module 01 — ${fetched.lectures.length > 1 ? `${fetched.lectures.length} Imported Lectures` : 'YouTube Playlist'}`,
      },
    ],
    lectures,
    lastStudiedAt: new Date().toISOString(),
    isImported: true,
  };
}
