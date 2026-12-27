import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, FolderPlus, Play } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AppShell } from '../components/AppShell';
import { getToneClasses } from '../data/sampleData';

export const PlaylistDetailsPage: React.FC = () => {
  const { id } = useParams();
  const {
    playlists,
    subjects,
    toggleLectureComplete,
    addCustomSection,
    moveLectureToSection,
  } = useApp();

  const [newSection, setNewSection] = useState('');
  const playlist = playlists.find((p) => p.id === id) ?? playlists[0];

  if (!playlist) {
    return (
      <AppShell>
        <div className="max-w-3xl mx-auto p-10 text-center space-y-3">
          <h1 className="font-display font-bold text-xl">Playlist not found</h1>
          <Link to="/library" className="text-sm text-secondary hover:underline">
            Return to Library
          </Link>
        </div>
      </AppShell>
    );
  }

  const subject = subjects.find((s) => s.id === playlist.subjectId);
  const tone = getToneClasses(subject?.tone ?? 'sage');
  const completedCount = playlist.lectures.filter((l) => l.completed).length;
  const pct = Math.round((completedCount / Math.max(1, playlist.lectures.length)) * 100);
  const resumeLec = playlist.lectures.find((l) => !l.completed) ?? playlist.lectures[0];

  const handleAddSection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSection.trim()) return;
    addCustomSection(playlist.id, newSection);
    setNewSection('');
  };

  return (
    <AppShell>
      <div className="max-w-5xl mx-auto px-4 md:px-6 py-6 md:py-8 space-y-6">
        <Link
          to="/library"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Library
        </Link>

        {/* Course Overview Card */}
        <section className="rounded-2xl border border-border bg-surface p-5 md:p-6 shadow-subtle flex flex-col md:flex-row gap-6">
          <img
            src={playlist.thumbnail}
            alt={playlist.title}
            className="w-full md:w-72 h-44 rounded-xl object-cover border border-border shrink-0"
          />
          <div className="flex-1 min-w-0 space-y-4">
            <div className="space-y-2">
              <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium ${tone.softBg} ${tone.text}`}>
                {subject?.name ?? 'General'}
              </span>
              <h1 className="font-display font-bold text-2xl text-ink">{playlist.title}</h1>
              <p className="text-sm text-ink-muted">
                {playlist.channelName} · {playlist.lectures.length} lectures · {playlist.totalDurationLabel}
              </p>
              <p className="text-sm text-ink-muted leading-relaxed">{playlist.description}</p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-ink-muted">
                  {completedCount} of {playlist.lectures.length} completed
                </span>
                <span className="font-mono tabular-nums font-medium text-ink">{pct}%</span>
              </div>
              <div className="h-2 rounded-full bg-surface-secondary overflow-hidden">
                <div className={`h-full rounded-full ${tone.bar}`} style={{ width: `${pct}%` }} />
              </div>
            </div>

            <Link
              to={`/learn/${playlist.id}/${resumeLec.id}`}
              className="inline-flex items-center gap-2 h-10 px-5 rounded-btn bg-primary text-primary-foreground text-sm font-medium hover:bg-primary-hover transition-colors"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              {completedCount === 0 ? 'Start Learning' : 'Resume Learning'}
            </Link>
          </div>
        </section>

        {/* Custom Section Creator */}
        <form
          onSubmit={handleAddSection}
          className="rounded-2xl border border-border bg-surface-warm p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2 text-xs text-ink-muted">
            <FolderPlus className="h-4 w-4 text-primary shrink-0" />
            <span>Create custom sections locally without modifying the original YouTube playlist.</span>
          </div>
          <div className="flex gap-2">
            <input
              value={newSection}
              onChange={(e) => setNewSection(e.target.value)}
              placeholder="e.g. Exam Revision"
              className="h-9 px-3 rounded-btn border border-border bg-surface text-xs text-ink focus:border-primary focus:outline-none"
            />
            <button
              type="submit"
              className="h-9 px-3.5 rounded-btn bg-secondary text-secondary-foreground text-xs font-medium hover:bg-secondary-hover shrink-0"
            >
              Add Section
            </button>
          </div>
        </form>

        {/* Organized Lecture List */}
        <div className="space-y-4">
          {playlist.modules.map((mod) => {
            const items = playlist.lectures.filter((l) => l.moduleId === mod.id);
            return (
              <section key={mod.id} className="rounded-2xl border border-border bg-surface overflow-hidden shadow-subtle">
                <div className="px-5 py-3.5 border-b border-border bg-surface-secondary/50 flex items-center justify-between">
                  <h2 className="font-display font-semibold text-sm text-ink">{mod.title}</h2>
                  <span className="text-xs font-mono tabular-nums text-ink-muted">
                    {items.filter((i) => i.completed).length}/{items.length} done
                  </span>
                </div>

                {items.length === 0 ? (
                  <p className="px-5 py-4 text-xs text-ink-muted">
                    No lectures in this section yet. Use the dropdown on any lecture to move it here.
                  </p>
                ) : (
                  <div className="divide-y divide-border/70">
                    {items.map((lec) => {
                      const isCurrent = lec.id === resumeLec.id && !lec.completed;
                      const lecPct = Math.round((lec.watchedSec / lec.durationSec) * 100);
                      return (
                        <div
                          key={lec.id}
                          className={`px-5 py-3.5 flex flex-col sm:flex-row sm:items-center gap-3 ${
                            isCurrent ? 'bg-pastel-sky-soft/40' : ''
                          }`}
                        >
                          <div className="flex items-center gap-3 flex-1 min-w-0">
                            <button
                              type="button"
                              aria-label={lec.completed ? 'Mark incomplete' : 'Mark complete'}
                              onClick={() => toggleLectureComplete(playlist.id, lec.id)}
                              className={`h-5 w-5 rounded-full border inline-flex items-center justify-center shrink-0 ${
                                lec.completed
                                  ? 'bg-primary border-primary text-primary-foreground'
                                  : 'border-border hover:border-primary'
                              }`}
                            >
                              {lec.completed && <Check className="h-3 w-3" strokeWidth={2.8} />}
                            </button>

                            <img
                              src={lec.thumbnail}
                              alt=""
                              className="w-16 h-10 rounded-md object-cover border border-border shrink-0 hidden sm:block"
                            />

                            <Link to={`/learn/${playlist.id}/${lec.id}`} className="min-w-0 flex-1 group">
                              <p className="text-sm font-medium text-ink group-hover:text-primary truncate">
                                {String(lec.number).padStart(2, '0')} · {lec.title}
                              </p>
                              <div className="flex items-center gap-2 text-xs text-ink-muted font-mono tabular-nums mt-0.5">
                                <span>{lec.durationLabel}</span>
                                {isCurrent && (
                                  <span className="font-sans text-[11px] font-medium px-2 py-0.5 rounded-full bg-pastel-sky-soft text-pastel-sky-ink">
                                    Current
                                  </span>
                                )}
                                {!lec.completed && lecPct > 0 && <span>· {lecPct}% watched</span>}
                              </div>
                            </Link>
                          </div>

                          <div className="flex items-center gap-2 shrink-0 pl-8 sm:pl-0">
                            {playlist.modules.length > 1 && (
                              <select
                                aria-label="Move lecture to section"
                                value={lec.moduleId}
                                onChange={(e) => moveLectureToSection(playlist.id, lec.id, e.target.value)}
                                className="h-8 px-2 rounded-btn border border-border bg-canvas text-[11px] text-ink-muted"
                              >
                                {playlist.modules.map((m) => (
                                  <option key={m.id} value={m.id}>
                                    {m.title}
                                  </option>
                                ))}
                              </select>
                            )}
                            <Link
                              to={`/learn/${playlist.id}/${lec.id}`}
                              className="h-8 px-3 rounded-btn border border-border bg-surface text-xs font-medium text-ink hover:bg-surface-secondary inline-flex items-center"
                            >
                              Watch
                            </Link>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
};
