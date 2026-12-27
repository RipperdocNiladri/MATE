import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  ChevronRight,
  Clock,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useReader } from '../context/ReaderContext';
import { AppShell } from '../components/AppShell';
import { SubjectIcon } from '../components/SubjectIcon';
import {
  WEEKLY_ACTIVITY,
  formatRemaining,
  formatTime,
  getToneClasses,
} from '../data/sampleData';
import { buildPlaylistFromFetched, fetchYouTubeMetadata } from '../services/youtubeApi';

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    user,
    subjects,
    playlists,
    focusTimer,
    toggleFocusRunning,
    resetFocusTimer,
    setFocusDurationMinutes,
    addImportedPlaylist,
    showToast,
  } = useApp();

  const [quickUrl, setQuickUrl] = useState('');
  const [importing, setImporting] = useState(false);
  const { documents, quizAttempts, pomodoroLogs } = useReader();

  const latestDoc = [...documents].sort(
    (a, b) => new Date(b.lastOpenedAt).getTime() - new Date(a.lastOpenedAt).getTime()
  )[0];
  const totalReadingSec = documents.reduce((s, d) => s + d.totalStudySeconds, 0);
  const totalReadingMin = Math.round(totalReadingSec / 60);
  const avgQuizScore =
    quizAttempts.length > 0
      ? Math.round(quizAttempts.reduce((s, a) => s + a.score, 0) / quizAttempts.length)
      : null;

  // Find current Continue Learning lecture (first incomplete in most recently studied playlist)
  const sortedPlaylists = [...playlists].sort(
    (a, b) => new Date(b.lastStudiedAt).getTime() - new Date(a.lastStudiedAt).getTime()
  );
  const currentPlaylist = sortedPlaylists[0];
  const currentLecture =
    currentPlaylist?.lectures.find((l) => !l.completed) ?? currentPlaylist?.lectures[0];
  const currentSubject = subjects.find((s) => s.id === currentPlaylist?.subjectId);
  const progressPct = currentLecture
    ? Math.round((currentLecture.watchedSec / currentLecture.durationSec) * 100)
    : 0;

  const maxWeeklyMin = Math.max(...WEEKLY_ACTIVITY.map((d) => d.minutes), 1);
  const totalWeeklyMin = WEEKLY_ACTIVITY.reduce((acc, d) => acc + d.minutes, 0);
  const totalWeeklyLectures = WEEKLY_ACTIVITY.reduce((acc, d) => acc + d.lectures, 0);
  const todayMin = WEEKLY_ACTIVITY[WEEKLY_ACTIVITY.length - 1]?.minutes ?? 0;

  const handleQuickImport = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickUrl.trim();
    if (!trimmed) {
      showToast('Paste a YouTube video or playlist URL first', 'info');
      return;
    }
    setImporting(true);
    try {
      const fetched = await fetchYouTubeMetadata(trimmed);
      const created = buildPlaylistFromFetched(fetched, 'sub-python');
      addImportedPlaylist(created);
      setQuickUrl('');
      navigate(`/learn/${created.id}/${created.lectures[0].id}`);
    } catch {
      showToast('Please enter a valid YouTube video or playlist URL', 'error');
    } finally {
      setImporting(false);
    }
  };

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto px-4 md:px-6 py-6 md:py-8 space-y-6">
        {/* Greeting Row */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h1 className="font-display font-bold text-[26px] md:text-[28px] tracking-[-0.02em] text-ink">
              Good morning, {user.name}.
            </h1>
            <p className="text-sm text-ink-muted mt-0.5">What would you like to learn today?</p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border bg-surface text-xs font-medium text-ink-muted self-start sm:self-auto">
            Sun, 27 Dec 2026
          </span>
        </div>

        {/* Top Row: Continue Learning (A) + Focus Session (B) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Section A — Continue Learning */}
          {currentPlaylist && currentLecture && (
            <section className="lg:col-span-8 rounded-2xl border border-border bg-surface p-5 md:p-6 shadow-subtle flex flex-col sm:flex-row gap-5 items-center">
              <div className="flex-1 min-w-0 w-full space-y-4">
                <div className="inline-flex items-center gap-2 text-xs font-medium text-pastel-sky-ink bg-pastel-sky-soft px-2.5 py-1 rounded-full">
                  <Play className="h-3 w-3 fill-current" />
                  Continue Learning · {currentSubject?.name ?? 'Study'}
                </div>

                <div>
                  <h2 className="font-display font-semibold text-xl text-ink truncate">
                    {currentPlaylist.title}
                  </h2>
                  <p className="text-sm text-ink-muted mt-0.5 truncate">
                    Lecture {String(currentLecture.number).padStart(2, '0')} · {currentLecture.title}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-2 rounded-full bg-surface-secondary overflow-hidden">
                      <div
                        className="h-full rounded-full bg-secondary transition-all duration-300"
                        style={{ width: `${Math.max(4, progressPct)}%` }}
                      />
                    </div>
                    <span className="text-xs font-mono tabular-nums text-ink-muted shrink-0">
                      {progressPct}%
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <Link
                    to={`/learn/${currentPlaylist.id}/${currentLecture.id}`}
                    className="inline-flex items-center gap-2 h-10 px-5 rounded-btn bg-secondary text-secondary-foreground text-sm font-medium hover:bg-secondary-hover transition-colors"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    Resume Learning ({formatRemaining(currentLecture.durationSec, currentLecture.watchedSec)})
                  </Link>
                </div>
              </div>

              <div className="w-full sm:w-56 h-40 rounded-xl overflow-hidden border border-border bg-pastel-sky-soft/40 shrink-0">
                <img
                  src="/images/study-room.png"
                  alt="Study workspace illustration"
                  className="w-full h-full object-cover"
                />
              </div>
            </section>
          )}

          {/* Section B — Focus Session */}
          <section className="lg:col-span-4 rounded-2xl border border-border bg-surface p-5 shadow-subtle flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-2 font-display font-semibold text-base text-ink">
                <Clock className="h-4 w-4 text-ink-muted" />
                Focus Session
              </div>
              <Link to="/focus" className="text-xs font-medium text-secondary hover:underline">
                Full room
              </Link>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div className="space-y-2">
                <div className="font-mono font-semibold text-4xl tracking-tight text-ink tabular-nums">
                  {formatTime(focusTimer.remainingSec)}
                </div>
                <div className="flex items-center gap-1.5">
                  {[15, 25, 45].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setFocusDurationMinutes(m)}
                      className={`px-2 py-0.5 rounded-full text-[11px] font-medium transition-colors ${
                        Math.round(focusTimer.durationSec / 60) === m
                          ? 'bg-pastel-lavender-soft text-pastel-lavender-ink'
                          : 'bg-surface-secondary text-ink-muted hover:text-ink'
                      }`}
                    >
                      {m}m
                    </button>
                  ))}
                </div>
              </div>
              <img
                src="/images/headphones-books.png"
                alt="Headphones and books"
                className="w-16 h-16 rounded-xl object-cover border border-border shrink-0"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleFocusRunning}
                className="flex-1 inline-flex items-center justify-center gap-1.5 h-10 rounded-btn bg-pastel-lavender text-pastel-lavender-ink text-sm font-medium hover:opacity-90 transition-opacity"
              >
                {focusTimer.running ? (
                  <>
                    <Pause className="h-3.5 w-3.5 fill-current" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5 fill-current" />
                    Start Session
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={resetFocusTimer}
                aria-label="Reset focus timer"
                className="h-10 w-10 inline-flex items-center justify-center rounded-btn border border-border bg-surface text-ink-muted hover:text-ink hover:bg-surface-secondary transition-colors"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          </section>
        </div>

        {/* Middle Row: Your Subjects (C) + Weekly Learning (D) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Section C — Your Subjects */}
          <section className="lg:col-span-7 rounded-2xl border border-border bg-surface p-5 md:p-6 shadow-subtle space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-semibold text-lg text-ink">Your Subjects</h2>
              <Link to="/library" className="text-xs font-medium text-secondary hover:underline">
                View all
              </Link>
            </div>

            <div className="divide-y divide-border/70">
              {subjects.map((sub) => {
                const subPlaylists = playlists.filter((p) => p.subjectId === sub.id);
                const totalLectures = subPlaylists.reduce((sum, p) => sum + p.lectures.length, 0);
                const completedLectures = subPlaylists.reduce(
                  (sum, p) => sum + p.lectures.filter((l) => l.completed).length,
                  0
                );
                const pct = totalLectures > 0 ? Math.round((completedLectures / totalLectures) * 100) : 0;
                const tone = getToneClasses(sub.tone);

                return (
                  <Link
                    key={sub.id}
                    to={`/library?subject=${sub.id}`}
                    className="flex items-center gap-3.5 py-3.5 first:pt-1 last:pb-1 group"
                  >
                    <SubjectIcon subject={sub} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-ink group-hover:text-primary transition-colors truncate">
                        {sub.name}
                      </p>
                      <p className="text-xs text-ink-muted">
                        {completedLectures} of {totalLectures} lectures
                      </p>
                    </div>
                    <div className="hidden sm:flex items-center gap-3 w-36 shrink-0">
                      <div className="flex-1 h-1.5 rounded-full bg-surface-secondary overflow-hidden">
                        <div
                          className={`h-full rounded-full ${tone.bar}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-xs font-mono tabular-nums text-ink-muted w-8 text-right">
                        {pct}%
                      </span>
                    </div>
                    <ChevronRight className="h-4 w-4 text-ink-muted group-hover:translate-x-0.5 transition-transform shrink-0" />
                  </Link>
                );
              })}
            </div>
          </section>

          {/* Section D — Weekly Learning */}
          <section className="lg:col-span-5 rounded-2xl border border-border bg-surface p-5 md:p-6 shadow-subtle flex flex-col justify-between gap-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display font-semibold text-lg text-ink">Weekly Learning</h2>
                <p className="text-xs text-ink-muted mt-0.5">
                  {Math.floor(totalWeeklyMin / 60)}h {totalWeeklyMin % 60}m total · {totalWeeklyLectures} lectures completed
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-pastel-sage-soft text-pastel-sage-ink text-[11px] font-medium shrink-0">
                Goal: {user.dailyGoalMinutes}m / day
              </span>
            </div>

            {/* Calm Bar Chart */}
            <div className="grid grid-cols-7 gap-2 items-end h-32 pt-2">
              {WEEKLY_ACTIVITY.map((d, idx) => {
                const heightPct = Math.max(14, Math.round((d.minutes / maxWeeklyMin) * 100));
                const isPeak = d.minutes === maxWeeklyMin;
                const isToday = idx === WEEKLY_ACTIVITY.length - 1;
                return (
                  <div key={d.day} className="flex flex-col items-center gap-1.5 h-full justify-end">
                    <div
                      title={`${d.day}: ${d.minutes} min`}
                      className={`w-full rounded-lg transition-all ${
                        isPeak
                          ? 'bg-secondary'
                          : isToday
                            ? 'bg-pastel-sage'
                            : 'bg-pastel-sky-soft dark:bg-pastel-sky/30'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                    <span className={`text-[11px] ${isToday ? 'font-semibold text-ink' : 'text-ink-muted'}`}>
                      {d.day}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="rounded-card bg-surface-warm border border-border/70 px-4 py-3 flex items-center justify-between gap-2 text-xs">
              <span className="text-ink-muted">
                Today: <strong className="text-ink">{todayMin}m</strong> of {user.dailyGoalMinutes}m optional goal. Learn at your own pace.
              </span>
              <Link to="/progress" className="font-medium text-secondary hover:underline shrink-0">
                Details
              </Link>
            </div>
          </section>
        </div>

        {/* Section E — Continue Reading & Document Snapshot */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <section className="lg:col-span-7 rounded-2xl border border-border bg-surface p-5 shadow-subtle flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-2 min-w-0 flex-1">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-pastel-sage-soft text-pastel-sage-ink text-[11px] font-medium">
                <BookOpen className="h-3 w-3" />
                Continue Reading
              </span>
              {latestDoc ? (
                <>
                  <h2 className="font-display font-semibold text-base text-ink truncate">
                    {latestDoc.title}
                  </h2>
                  <p className="text-xs text-ink-muted">
                    Page {latestDoc.currentPage} of {latestDoc.pageCount} · {latestDoc.readingProgress}% visited
                  </p>
                </>
              ) : (
                <>
                  <h2 className="font-display font-semibold text-base text-ink">
                    Bring your PDFs & notes inside
                  </h2>
                  <p className="text-xs text-ink-muted">
                    Upload PDF or TXT study materials to read, highlight, and study in M.A.T.E. Reader.
                  </p>
                </>
              )}
            </div>
            <Link
              to={latestDoc ? `/reader/${latestDoc.id}` : '/documents'}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-btn bg-primary text-primary-foreground text-xs font-medium hover:bg-primary-hover shrink-0"
            >
              <BookOpen className="h-3.5 w-3.5" />
              {latestDoc ? 'Resume Reading' : 'Open Documents'}
            </Link>
          </section>

          <section className="lg:col-span-5 rounded-2xl border border-border bg-surface p-5 shadow-subtle grid grid-cols-3 gap-3 text-center">
            <div>
              <p className="text-[11px] text-ink-muted">Reading Time</p>
              <p className="font-display font-bold text-lg text-ink tabular-nums mt-0.5">{totalReadingMin}m</p>
            </div>
            <div>
              <p className="text-[11px] text-ink-muted">Focus Sessions</p>
              <p className="font-display font-bold text-lg text-ink tabular-nums mt-0.5">{pomodoroLogs.length}</p>
            </div>
            <div>
              <p className="text-[11px] text-ink-muted">Quiz Avg</p>
              <p className="font-display font-bold text-lg text-ink tabular-nums mt-0.5">
                {avgQuizScore !== null ? `${avgQuizScore}%` : '—'}
              </p>
            </div>
          </section>
        </div>

        {/* Section F — Quick Import */}
        <section className="rounded-2xl border border-border bg-surface p-5 shadow-subtle">
          <form
            onSubmit={handleQuickImport}
            className="flex flex-col md:flex-row md:items-center justify-between gap-4"
          >
            <div>
              <h2 className="font-display font-semibold text-base text-ink">Quick Import</h2>
              <p className="text-xs text-ink-muted mt-0.5">
                Paste a YouTube video or playlist URL to add it directly to your library.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto md:min-w-[380px]">
              <input
                type="url"
                value={quickUrl}
                onChange={(e) => setQuickUrl(e.target.value)}
                placeholder="https://www.youtube.com/playlist?list=..."
                aria-label="Quick import YouTube URL"
                className="flex-1 h-10 px-3 rounded-btn border border-border bg-canvas text-sm text-ink placeholder:text-ink-muted focus:border-primary focus:outline-none"
              />
              <button
                type="submit"
                disabled={importing}
                className="h-10 px-4 rounded-btn bg-primary text-primary-foreground text-sm font-medium hover:bg-primary-hover transition-colors shrink-0 disabled:opacity-60"
              >
                {importing ? 'Loading…' : 'Import'}
              </button>
            </div>
          </form>
        </section>
      </div>
    </AppShell>
  );
};
