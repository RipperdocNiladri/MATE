import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  EyeOff,
  FileText,
  FolderOpen,
  Link2,
  Loader2,
  Lock,
  Play,
  TrendingUp,
  Youtube,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BrandLogo } from '../components/BrandLogo';
import { ThemeToggle } from '../components/ThemeToggle';
import { DocumentDropzone } from '../components/DocumentDropzone';
import { extractYouTubeInfo } from '../data/sampleData';
import {
  FetchedYouTubeResult,
  buildPlaylistFromFetched,
  fetchYouTubeMetadata,
} from '../services/youtubeApi';

type PreviewState = 'valid' | 'loading' | 'invalid' | 'private' | 'unavailable';

export const WelcomePage: React.FC = () => {
  const navigate = useNavigate();
  const { subjects, addImportedPlaylist, connectYouTube, user } = useApp();
  const [url, setUrl] = useState('https://www.youtube.com/watch?v=spUNpyF58BY');
  const [learningMode, setLearningMode] = useState<'youtube' | 'document'>('youtube');
  const [previewState, setPreviewState] = useState<PreviewState>('valid');
  const [subjectId, setSubjectId] = useState('sub-ee');
  const [fetched, setFetched] = useState<FetchedYouTubeResult | null>(null);
  const [previewMeta, setPreviewMeta] = useState({
    kind: 'video' as 'playlist' | 'video',
    title: 'But what is the Fourier Transform? A visual introduction.',
    channel: '3Blue1Brown',
    lectures: 1,
    duration: 'YouTube Video',
    thumb: 'https://i.ytimg.com/vi/spUNpyF58BY/hqdefault.jpg',
    ytId: 'spUNpyF58BY',
  });

  const handlePreview = async (rawUrl: string) => {
    setUrl(rawUrl);
    const trimmed = rawUrl.trim();
    if (!trimmed) {
      setPreviewState('invalid');
      return;
    }
    const lower = trimmed.toLowerCase();
    if (lower.includes('private')) {
      setPreviewState('private');
      return;
    }
    if (lower.includes('unavailable')) {
      setPreviewState('unavailable');
      return;
    }
    setPreviewState('loading');
    try {
      const result = await fetchYouTubeMetadata(trimmed);
      setFetched(result);
      setPreviewMeta({
        kind: result.kind,
        title: result.title,
        channel: result.channelName,
        lectures: result.lectures.length,
        duration: result.totalDurationLabel,
        thumb: result.thumbnail,
        ytId: result.youtubeVideoId ?? result.youtubePlaylistId ?? '',
      });
      setPreviewState('valid');
    } catch (err) {
      const code = err instanceof Error ? err.message : '';
      if (code === 'PRIVATE_OR_EMPTY') setPreviewState('private');
      else if (code === 'UNAVAILABLE') setPreviewState('unavailable');
      else setPreviewState('invalid');
    }
  };

  const handleImportAndLearn = async () => {
    let result = fetched;
    if (!result) {
      try {
        result = await fetchYouTubeMetadata(url);
      } catch {
        setPreviewState('invalid');
        return;
      }
    }
    const created = buildPlaylistFromFetched(result, subjectId);
    addImportedPlaylist(created);
    navigate(`/learn/${created.id}/${created.lectures[0].id}`);
  };

  const handleConnectYouTube = () => {
    connectYouTube();
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      {/* Header */}
      <header className="w-full border-b border-border bg-canvas/95">
        <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="shrink-0">
            <BrandLogo />
          </Link>

          <nav className="hidden sm:flex items-center gap-7 text-sm font-medium text-ink-muted" aria-label="Primary">
            <Link to="/" className="text-ink">
              Home
            </Link>
            <a href="#features" className="hover:text-ink transition-colors">
              Features
            </a>
            <a href="#about" className="hover:text-ink transition-colors">
              About
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <Link
              to={user.signedIn ? '/dashboard' : '/auth/login'}
              className="inline-flex items-center justify-center h-9 px-4 rounded-btn border border-border bg-surface text-sm font-medium text-ink hover:bg-surface-secondary transition-colors"
            >
              {user.signedIn ? 'Open Dashboard' : 'Sign in'}
            </Link>
          </div>
        </div>
      </header>

      {/* Main Hero */}
      <main className="flex-1">
        <section className="max-w-6xl mx-auto px-5 pt-12 pb-10 md:pt-16 md:pb-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Copy & Importer */}
            <div className="lg:col-span-7 space-y-6">
              <div className="space-y-3.5">
                <h1 className="font-display font-bold text-[32px] sm:text-[42px] leading-[1.14] tracking-[-0.02em] text-ink">
                  Your space to learn,
                  <br />
                  without distractions.
                </h1>
                <p className="text-base text-ink-muted max-w-xl leading-relaxed">
                  Bring your favourite YouTube lectures into a quieter, more focused learning environment.
                </p>
              </div>

              {/* Central Import Card with Mode Switcher */}
              <div className="rounded-2xl border border-border bg-surface p-4 sm:p-5 shadow-subtle space-y-3.5">
                <div className="inline-flex w-full p-1 rounded-btn bg-surface-secondary border border-border/70">
                  <button
                    type="button"
                    onClick={() => setLearningMode('youtube')}
                    className={`flex-1 h-9 rounded-[7px] text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors ${
                      learningMode === 'youtube'
                        ? 'bg-surface text-ink shadow-subtle'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    <Youtube className="h-3.5 w-3.5 text-secondary" />
                    YouTube Video / Playlist
                  </button>
                  <button
                    type="button"
                    onClick={() => setLearningMode('document')}
                    className={`flex-1 h-9 rounded-[7px] text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors ${
                      learningMode === 'document'
                        ? 'bg-surface text-ink shadow-subtle'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    <FileText className="h-3.5 w-3.5 text-primary" />
                    PDF / Text Document
                  </button>
                </div>

                {learningMode === 'document' ? (
                  <DocumentDropzone compact />
                ) : (
                  <>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <div className="relative flex-1">
                    <Link2 className="h-4 w-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="url"
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handlePreview(url)}
                      placeholder="Paste a YouTube video or playlist URL"
                      aria-label="YouTube video or playlist URL"
                      className="w-full h-11 pl-10 pr-3 rounded-btn border border-border bg-canvas text-sm text-ink placeholder:text-ink-muted focus:border-primary focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handlePreview(url)}
                    className="h-11 px-5 rounded-btn bg-primary text-primary-foreground text-sm font-medium hover:bg-primary-hover transition-colors shrink-0"
                  >
                    Start Learning
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-ink-muted">Both individual videos and playlists are supported.</span>
                  <button
                    type="button"
                    onClick={handleConnectYouTube}
                    className="inline-flex items-center gap-1.5 font-medium text-secondary hover:underline"
                  >
                    <Youtube className="h-3.5 w-3.5" />
                    Connect YouTube
                  </button>
                </div>

                {/* Preview State Switcher (for testing MVP states cleanly) */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-border/70">
                  <span className="text-[11px] text-ink-muted mr-1">Preview state:</span>
                  {(
                    [
                      ['valid', 'Valid Playlist'],
                      ['loading', 'Loading'],
                      ['invalid', 'Invalid URL'],
                      ['private', 'Private Video'],
                      ['unavailable', 'Unavailable'],
                    ] as [PreviewState, string][]
                  ).map(([stateKey, label]) => (
                    <button
                      key={stateKey}
                      type="button"
                      onClick={() => setPreviewState(stateKey)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors ${
                        previewState === stateKey
                          ? 'bg-pastel-sage-soft text-pastel-sage-ink'
                          : 'bg-surface-secondary text-ink-muted hover:text-ink'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {/* Dynamic Preview Area */}
                {previewState === 'loading' && (
                  <div className="rounded-card border border-border bg-surface-warm p-4 flex items-center gap-3 text-sm text-ink-muted">
                    <Loader2 className="h-4 w-4 animate-spin text-primary shrink-0" />
                    <span>Reading lecture title, channel, and duration from YouTube…</span>
                  </div>
                )}

                {previewState === 'invalid' && (
                  <div className="rounded-card border border-red-200 dark:border-red-900/50 bg-red-50/70 dark:bg-red-950/30 p-3.5 flex items-start gap-2.5 text-sm text-red-700 dark:text-red-300">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium">Invalid YouTube URL</p>
                      <p className="text-xs opacity-90 mt-0.5">
                        Paste a link starting with youtube.com/watch?v=, youtube.com/playlist?list=, or youtu.be/.
                      </p>
                    </div>
                  </div>
                )}

                {previewState === 'private' && (
                  <div className="rounded-card border border-pastel-peach bg-pastel-peach-soft p-3.5 flex items-start gap-2.5 text-sm text-pastel-peach-ink">
                    <Lock className="h-4 w-4 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium">This video or playlist is private</p>
                      <p className="text-xs opacity-90 mt-0.5">
                        Connect your YouTube account with read-only access or switch the playlist to Unlisted / Public.
                      </p>
                    </div>
                  </div>
                )}

                {previewState === 'unavailable' && (
                  <div className="rounded-card border border-border bg-surface-secondary p-3.5 flex items-start gap-2.5 text-sm text-ink-muted">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-ink">Video unavailable</p>
                      <p className="text-xs mt-0.5">
                        This lecture may have been removed or embedding is disabled by its uploader.
                      </p>
                    </div>
                  </div>
                )}

                {previewState === 'valid' && (
                  <div className="rounded-card border border-border bg-surface-warm p-3.5 flex flex-col sm:flex-row gap-3.5 items-start sm:items-center">
                    <img
                      src={previewMeta.thumb}
                      alt={previewMeta.title}
                      className="w-full sm:w-28 h-20 sm:h-[72px] rounded-[10px] object-cover border border-border shrink-0"
                    />
                    <div className="flex-1 min-w-0 space-y-2 w-full">
                      <div>
                        <p className="font-semibold text-sm text-ink truncate">{previewMeta.title}</p>
                        <p className="text-xs text-ink-muted mt-0.5">
                          {previewMeta.channel} ·{' '}
                          {previewMeta.kind === 'playlist'
                            ? `${previewMeta.lectures} lectures · ${previewMeta.duration}`
                            : previewMeta.duration}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          aria-label="Choose subject category"
                          value={subjectId}
                          onChange={(e) => setSubjectId(e.target.value)}
                          className="h-8 px-2.5 rounded-btn border border-border bg-surface text-xs font-medium text-ink"
                        >
                          {subjects.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={handleImportAndLearn}
                          className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-btn bg-secondary text-secondary-foreground text-xs font-medium hover:bg-secondary-hover transition-colors"
                        >
                          <Play className="h-3 w-3 fill-current" />
                          Import and Start Learning
                        </button>
                      </div>
                    </div>
                  </div>
                )}
                  </>
                )}
              </div>
            </div>

            {/* Right Illustration */}
            <div className="lg:col-span-5 flex justify-center lg:justify-end">
              <div className="w-full max-w-md rounded-2xl border border-border bg-surface-warm p-3 shadow-subtle">
                <img
                  src="/images/hero-desk.png"
                  alt="Quiet study desk with laptop, books, and headphones"
                  className="w-full h-auto rounded-xl object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Three Compact Features */}
        <section id="features" className="max-w-6xl mx-auto px-5 py-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="rounded-2xl border border-border bg-surface p-5 space-y-2.5">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] bg-pastel-sage-soft text-pastel-sage-ink">
                <EyeOff className="h-[18px] w-[18px]" strokeWidth={1.85} />
              </span>
              <h2 className="font-display font-semibold text-base text-ink">Distraction-free learning</h2>
              <p className="text-sm text-ink-muted leading-relaxed">
                Watch lectures without comments, Shorts, or algorithmic recommendations competing for your attention.
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-surface p-5 space-y-2.5">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] bg-pastel-sky-soft text-pastel-sky-ink">
                <FolderOpen className="h-[18px] w-[18px]" strokeWidth={1.85} />
              </span>
              <h2 className="font-display font-semibold text-base text-ink">Organized study materials</h2>
              <p className="text-sm text-ink-muted leading-relaxed">
                Group playlists by subject, keep timestamped lecture notes, and practice with AI-assisted quizzes.
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-surface p-5 space-y-2.5">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] bg-pastel-lavender-soft text-pastel-lavender-ink">
                <TrendingUp className="h-[18px] w-[18px]" strokeWidth={1.85} />
              </span>
              <h2 className="font-display font-semibold text-base text-ink">Meaningful progress tracking</h2>
              <p className="text-sm text-ink-muted leading-relaxed">
                Track completed lectures and quiet focus sessions at your own pace—no streaks or leaderboards.
              </p>
            </div>
          </div>
        </section>

        {/* Quiet About note */}
        <section id="about" className="max-w-6xl mx-auto px-5 py-8">
          <div className="rounded-2xl border border-border bg-surface-warm px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="font-display font-semibold text-sm text-ink">Designed as a quiet digital study room.</p>
              <p className="text-xs text-ink-muted mt-0.5">
                M.A.T.E. respects YouTube API policies: videos are never downloaded, ads are never bypassed, and sample data is labeled clearly.
              </p>
            </div>
            <Link
              to="/dashboard"
              className="inline-flex items-center justify-center h-9 px-4 rounded-btn border border-border bg-surface text-xs font-medium text-ink hover:bg-surface-secondary transition-colors shrink-0"
            >
              Explore Demo Workspace
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-canvas">
        <div className="max-w-6xl mx-auto px-5 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-ink-muted">
          <span>M.A.T.E. — Less noise. More knowledge.</span>
          <div className="flex items-center gap-5">
            <Link to="/privacy" className="hover:text-ink transition-colors">
              Privacy Policy
            </Link>
            <Link to="/terms" className="hover:text-ink transition-colors">
              Terms of Service
            </Link>
            <Link to="/dashboard" className="font-medium text-ink hover:text-primary transition-colors">
              Open Dashboard
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
