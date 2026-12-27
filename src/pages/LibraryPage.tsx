import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Grid2X2,
  List,
  MoreHorizontal,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AppShell } from '../components/AppShell';
import { ImportModal } from '../components/ImportModal';
import { getToneClasses } from '../data/sampleData';

type LibTab = 'all' | 'playlists' | 'videos' | 'in_progress' | 'completed';

export const LibraryPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialSubject = searchParams.get('subject') ?? 'all';
  const { subjects, playlists, deletePlaylist, reassignPlaylistSubject, showToast } = useApp();

  const [tab, setTab] = useState<LibTab>('all');
  const [subjectFilter, setSubjectFilter] = useState<string>(initialSubject);
  const [sortBy, setSortBy] = useState<'recent' | 'title' | 'progress'>('recent');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [importOpen, setImportOpen] = useState(false);
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const [previewEmpty, setPreviewEmpty] = useState(false);

  const filtered = useMemo(() => {
    if (previewEmpty) return [];
    let list = [...playlists];
    if (subjectFilter !== 'all') {
      list = list.filter((p) => p.subjectId === subjectFilter);
    }
    if (tab === 'playlists') list = list.filter((p) => p.type === 'playlist');
    if (tab === 'videos') list = list.filter((p) => p.type === 'video');
    if (tab === 'in_progress') {
      list = list.filter((p) => {
        const done = p.lectures.filter((l) => l.completed).length;
        return done < p.lectures.length;
      });
    }
    if (tab === 'completed') {
      list = list.filter((p) => p.lectures.every((l) => l.completed));
    }

    list.sort((a, b) => {
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      if (sortBy === 'progress') {
        const pa = a.lectures.filter((l) => l.completed).length / Math.max(1, a.lectures.length);
        const pb = b.lectures.filter((l) => l.completed).length / Math.max(1, b.lectures.length);
        return pb - pa;
      }
      return new Date(b.lastStudiedAt).getTime() - new Date(a.lastStudiedAt).getTime();
    });
    return list;
  }, [playlists, tab, subjectFilter, sortBy, previewEmpty]);

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto px-4 md:px-6 py-6 md:py-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-display font-bold text-[26px] md:text-[28px] text-ink">Your Library</h1>
            <p className="text-sm text-ink-muted mt-0.5">
              Organized playlists and lectures, grouped by subject.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => showToast('YouTube library synced (simulated)', 'success')}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-btn border border-border bg-surface text-xs font-medium text-ink hover:bg-surface-secondary transition-colors"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Sync YouTube
            </button>
            <button
              type="button"
              onClick={() => setPreviewEmpty(!previewEmpty)}
              className="inline-flex items-center h-9 px-3 rounded-btn border border-border bg-surface text-xs font-medium text-ink-muted hover:text-ink"
            >
              {previewEmpty ? 'Show Library' : 'Preview Empty'}
            </button>
            <button
              type="button"
              onClick={() => setImportOpen(true)}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-btn bg-primary text-primary-foreground text-xs font-medium hover:bg-primary-hover transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              Import YouTube
            </button>
          </div>
        </div>

        {/* Tabs & Controls */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['all', `All (${playlists.length})`],
                ['playlists', 'Playlists'],
                ['videos', 'Videos'],
                ['in_progress', 'In Progress'],
                ['completed', 'Completed'],
              ] as [LibTab, string][]
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setTab(k)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                  tab === k
                    ? 'bg-pastel-sage-soft text-pastel-sage-ink'
                    : 'text-ink-muted hover:text-ink hover:bg-surface-secondary'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <select
              aria-label="Filter by subject"
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="h-9 px-3 rounded-btn border border-border bg-surface text-xs font-medium text-ink"
            >
              <option value="all">All Subjects</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Sort library"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'recent' | 'title' | 'progress')}
              className="h-9 px-3 rounded-btn border border-border bg-surface text-xs font-medium text-ink"
            >
              <option value="recent">Recently studied</option>
              <option value="title">Title A–Z</option>
              <option value="progress">Completion %</option>
            </select>

            <div className="inline-flex rounded-btn border border-border bg-surface p-0.5">
              <button
                type="button"
                aria-label="Grid view"
                onClick={() => setViewMode('grid')}
                className={`h-8 w-8 inline-flex items-center justify-center rounded-[7px] ${
                  viewMode === 'grid' ? 'bg-surface-secondary text-ink' : 'text-ink-muted'
                }`}
              >
                <Grid2X2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="List view"
                onClick={() => setViewMode('list')}
                className={`h-8 w-8 inline-flex items-center justify-center rounded-[7px] ${
                  viewMode === 'list' ? 'bg-surface-secondary text-ink' : 'text-ink-muted'
                }`}
              >
                <List className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Empty State */}
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-surface p-10 text-center space-y-4">
            <img
              src="/images/headphones-books.png"
              alt="Empty library illustration"
              className="w-24 h-24 mx-auto rounded-2xl object-cover border border-border"
            />
            <div className="space-y-1">
              <h2 className="font-display font-semibold text-lg text-ink">No playlists here yet</h2>
              <p className="text-sm text-ink-muted max-w-sm mx-auto">
                Bring your favourite YouTube course or lecture into a quieter, focused study library.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setPreviewEmpty(false);
                setImportOpen(true);
              }}
              className="inline-flex items-center gap-1.5 h-10 px-5 rounded-btn bg-primary text-primary-foreground text-sm font-medium hover:bg-primary-hover"
            >
              <Plus className="h-4 w-4" />
              Import Your First Playlist
            </button>
          </div>
        ) : (
          <div
            className={
              viewMode === 'grid'
                ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5'
                : 'space-y-3'
            }
          >
            {filtered.map((pl) => {
              const subject = subjects.find((s) => s.id === pl.subjectId);
              const tone = getToneClasses(subject?.tone ?? 'sage');
              const done = pl.lectures.filter((l) => l.completed).length;
              const pct = Math.round((done / Math.max(1, pl.lectures.length)) * 100);
              const nextLec = pl.lectures.find((l) => !l.completed) ?? pl.lectures[0];

              return (
                <article
                  key={pl.id}
                  className={`rounded-2xl border border-border bg-surface shadow-subtle overflow-hidden relative flex ${
                    viewMode === 'grid' ? 'flex-col' : 'flex-col sm:flex-row sm:items-center'
                  }`}
                >
                  <Link
                    to={`/playlist/${pl.id}`}
                    className={
                      viewMode === 'grid'
                        ? 'block h-40 w-full overflow-hidden border-b border-border/70'
                        : 'block h-32 sm:h-24 sm:w-40 shrink-0 overflow-hidden border-b sm:border-b-0 sm:border-r border-border/70'
                    }
                  >
                    <img
                      src={pl.thumbnail}
                      alt={pl.title}
                      className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-200"
                    />
                  </Link>

                  <div className="p-4 flex-1 flex flex-col gap-3 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium truncate ${tone.softBg} ${tone.text}`}
                      >
                        {subject?.shortName ?? 'General'}
                      </span>
                      <span className="text-xs font-mono tabular-nums text-ink-muted shrink-0">
                        {done}/{pl.lectures.length}
                      </span>
                    </div>

                    <div className="min-w-0">
                      <Link
                        to={`/playlist/${pl.id}`}
                        className="font-display font-semibold text-base text-ink hover:text-primary transition-colors line-clamp-1"
                      >
                        {pl.title}
                      </Link>
                      <p className="text-xs text-ink-muted mt-0.5 truncate">
                        {pl.channelName} · {pl.totalDurationLabel}
                      </p>
                    </div>

                    <div className="h-1.5 rounded-full bg-surface-secondary overflow-hidden">
                      <div className={`h-full rounded-full ${tone.bar}`} style={{ width: `${pct}%` }} />
                    </div>

                    <div className="flex items-center gap-2 mt-auto pt-1">
                      <Link
                        to={`/learn/${pl.id}/${nextLec.id}`}
                        className="flex-1 inline-flex items-center justify-center h-9 rounded-btn bg-primary text-primary-foreground text-xs font-medium hover:bg-primary-hover transition-colors"
                      >
                        {done === pl.lectures.length ? 'Review' : 'Continue Learning'}
                      </Link>
                      <div className="relative">
                        <button
                          type="button"
                          aria-label="More options"
                          onClick={() => setMenuOpenId(menuOpenId === pl.id ? null : pl.id)}
                          className="h-9 w-9 inline-flex items-center justify-center rounded-btn border border-border bg-surface text-ink-muted hover:text-ink hover:bg-surface-secondary"
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </button>
                        {menuOpenId === pl.id && (
                          <div className="absolute right-0 bottom-11 w-48 rounded-card border border-border bg-surface shadow-popover p-1.5 z-30 text-xs">
                            <p className="px-2 py-1 text-[10px] font-medium text-ink-muted">Move to subject</p>
                            {subjects.map((s) => (
                              <button
                                key={s.id}
                                type="button"
                                onClick={() => {
                                  reassignPlaylistSubject(pl.id, s.id);
                                  setMenuOpenId(null);
                                }}
                                className="w-full text-left px-2 py-1.5 rounded-md hover:bg-surface-secondary text-ink"
                              >
                                {s.name}
                              </button>
                            ))}
                            <div className="border-t border-border my-1" />
                            <button
                              type="button"
                              onClick={() => {
                                deletePlaylist(pl.id);
                                setMenuOpenId(null);
                              }}
                              className="w-full text-left px-2 py-1.5 rounded-md hover:bg-red-50 dark:hover:bg-red-950/40 text-red-600 dark:text-red-400 inline-flex items-center gap-1.5"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Remove
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <ImportModal open={importOpen} onClose={() => setImportOpen(false)} />
    </AppShell>
  );
};
