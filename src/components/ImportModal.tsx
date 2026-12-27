import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Link2, Loader2, Lock, Play, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  FetchedYouTubeResult,
  buildPlaylistFromFetched,
  fetchYouTubeMetadata,
  hasYouTubeApiKey,
} from '../services/youtubeApi';

interface ImportModalProps {
  open: boolean;
  onClose: () => void;
  initialUrl?: string;
}

export const ImportModal: React.FC<ImportModalProps> = ({ open, onClose, initialUrl = '' }) => {
  const navigate = useNavigate();
  const { subjects, addImportedPlaylist } = useApp();
  const [url, setUrl] = useState(initialUrl);
  const [status, setStatus] = useState<'idle' | 'loading' | 'valid' | 'invalid' | 'private' | 'unavailable'>('idle');
  const [fetched, setFetched] = useState<FetchedYouTubeResult | null>(null);
  const [titleOverride, setTitleOverride] = useState('');
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? 'sub-ee');

  if (!open) return null;

  const inspectUrl = async (raw: string) => {
    setUrl(raw);
    const trimmed = raw.trim();
    if (!trimmed) {
      setStatus('idle');
      setFetched(null);
      return;
    }

    setStatus('loading');
    setFetched(null);
    try {
      const result = await fetchYouTubeMetadata(trimmed);
      setFetched(result);
      setTitleOverride(result.title);
      setStatus('valid');
    } catch (err) {
      const code = err instanceof Error ? err.message : '';
      if (code === 'PRIVATE_OR_EMPTY') setStatus('private');
      else if (code === 'UNAVAILABLE') setStatus('unavailable');
      else setStatus('invalid');
    }
  };

  const handleImport = () => {
    if (status !== 'valid' || !fetched) return;
    const pl = buildPlaylistFromFetched(
      { ...fetched, title: titleOverride.trim() || fetched.title },
      subjectId
    );
    addImportedPlaylist(pl);
    onClose();
    setUrl('');
    setStatus('idle');
    setFetched(null);
    navigate(`/learn/${pl.id}/${pl.lectures[0].id}`);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/25 dark:bg-black/45"
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-border bg-surface p-6 shadow-popover">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h2 id="import-modal-title" className="font-display font-semibold text-lg text-ink">
              Import from YouTube
            </h2>
            <p className="text-sm text-ink-muted mt-0.5">
              {hasYouTubeApiKey()
                ? 'YouTube Data API v3 connected — full playlist details enabled.'
                : 'Paste any real YouTube video or playlist URL to watch it directly in M.A.T.E.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close import dialog"
            className="h-8 w-8 inline-flex items-center justify-center rounded-btn text-ink-muted hover:bg-surface-secondary hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <label className="block text-xs font-medium text-ink-muted mb-1.5">YouTube URL</label>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Link2 className="h-4 w-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && inspectUrl(url)}
              placeholder="https://www.youtube.com/watch?v=... or playlist?list=..."
              className="w-full h-10 pl-9 pr-3 rounded-btn border border-border bg-canvas text-sm text-ink placeholder:text-ink-muted focus:border-primary focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => inspectUrl(url)}
            className="h-10 px-4 rounded-btn bg-primary text-primary-foreground text-sm font-medium hover:bg-primary-hover transition-colors"
          >
            Load
          </button>
        </div>

        <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => inspectUrl('https://www.youtube.com/watch?v=spUNpyF58BY')}
            className="px-2 py-1 rounded-md bg-surface-secondary text-ink-muted hover:text-ink"
          >
            Try 3Blue1Brown video
          </button>
          <button
            type="button"
            onClick={() => inspectUrl('https://www.youtube.com/playlist?list=PLZHQObOWTQDPD3MizzM2xVFitgF8hE_ab')}
            className="px-2 py-1 rounded-md bg-surface-secondary text-ink-muted hover:text-ink"
          >
            Try Linear Algebra playlist
          </button>
        </div>

        <div className="mt-5">
          {status === 'loading' && (
            <div className="flex items-center gap-2.5 p-4 rounded-card border border-border bg-surface-secondary text-sm text-ink-muted">
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
              Fetching lecture metadata from YouTube…
            </div>
          )}

          {status === 'invalid' && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-card border border-red-200 dark:border-red-900/50 bg-red-50/70 dark:bg-red-950/30 text-sm text-red-700 dark:text-red-300">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>Please enter a valid youtube.com or youtu.be video or playlist link.</span>
            </div>
          )}

          {status === 'private' && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-card border border-pastel-peach bg-pastel-peach-soft text-sm text-pastel-peach-ink">
              <Lock className="h-4 w-4 shrink-0 mt-0.5" />
              <span>This playlist appears to be private or empty. Make it Public/Unlisted or try another URL.</span>
            </div>
          )}

          {status === 'unavailable' && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-card border border-border bg-surface-secondary text-sm text-ink-muted">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>This lecture is unavailable or embedding was disabled by its creator.</span>
            </div>
          )}

          {status === 'valid' && fetched && (
            <div className="rounded-card border border-border bg-surface-warm p-4 space-y-3">
              <div className="flex gap-3.5">
                <img
                  src={fetched.thumbnail}
                  alt={fetched.title}
                  className="w-24 h-16 rounded-[10px] object-cover border border-border shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <span className="inline-block text-[11px] font-medium px-2 py-0.5 rounded-full bg-pastel-sage-soft text-pastel-sage-ink mb-1">
                    {fetched.kind === 'playlist'
                      ? fetched.lectures.length > 1
                        ? `Playlist · ${fetched.lectures.length} lectures`
                        : 'Live Playlist Player'
                      : 'YouTube Video'}
                    {fetched.source === 'api' && ' · API'}
                  </span>
                  <input
                    value={titleOverride}
                    onChange={(e) => setTitleOverride(e.target.value)}
                    className="w-full text-sm font-semibold text-ink bg-transparent border-b border-transparent focus:border-primary focus:outline-none truncate"
                  />
                  <p className="text-xs text-ink-muted truncate">
                    {fetched.channelName} · {fetched.totalDurationLabel}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <select
                  value={subjectId}
                  onChange={(e) => setSubjectId(e.target.value)}
                  className="h-9 px-3 rounded-btn border border-border bg-surface text-xs font-medium text-ink"
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleImport}
                  className="ml-auto inline-flex items-center gap-1.5 h-9 px-4 rounded-btn bg-secondary text-secondary-foreground text-xs font-medium hover:bg-secondary-hover transition-colors"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Watch in M.A.T.E.
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
