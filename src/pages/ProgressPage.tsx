import React, { useState } from 'react';
import { Award, BookOpen, CheckCircle2, Clock } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AppShell } from '../components/AppShell';
import {
  INITIAL_MILESTONES,
  MONTHLY_ACTIVITY,
  WEEKLY_ACTIVITY,
  getToneClasses,
} from '../data/sampleData';

export const ProgressPage: React.FC = () => {
  const { subjects, playlists, user } = useApp();
  const [range, setRange] = useState<'week' | 'month'>('week');

  const totalLectures = playlists.reduce((s, p) => s + p.lectures.length, 0);
  const completedLectures = playlists.reduce(
    (s, p) => s + p.lectures.filter((l) => l.completed).length,
    0
  );
  const completedPlaylists = playlists.filter((p) =>
    p.lectures.every((l) => l.completed)
  ).length;

  const maxWeek = Math.max(...WEEKLY_ACTIVITY.map((d) => d.minutes), 1);
  const maxMonth = Math.max(...MONTHLY_ACTIVITY.map((d) => d.hours), 1);

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto px-4 md:px-6 py-6 md:py-8 space-y-6">
        <div>
          <h1 className="font-display font-bold text-[26px] md:text-[28px] text-ink">Learning Progress</h1>
          <p className="text-sm text-ink-muted mt-0.5">
            A calm overview of your study rhythm—no leaderboards, rankings, or pressure.
          </p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-border bg-surface p-5 shadow-subtle">
            <p className="text-xs font-medium text-ink-muted">Total Study Time</p>
            <p className="font-display font-bold text-3xl text-ink mt-1.5 tabular-nums">34h 15m</p>
            <p className="text-xs text-ink-muted mt-1">At your own steady pace</p>
          </div>
          <div className="rounded-2xl border border-border bg-surface p-5 shadow-subtle">
            <p className="text-xs font-medium text-ink-muted">Completed Lectures</p>
            <p className="font-display font-bold text-3xl text-ink mt-1.5 tabular-nums">
              {completedLectures}
            </p>
            <p className="text-xs text-ink-muted mt-1">
              Of {totalLectures} across {subjects.length} subjects
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-surface p-5 shadow-subtle">
            <p className="text-xs font-medium text-ink-muted">Completed Playlists</p>
            <p className="font-display font-bold text-3xl text-ink mt-1.5 tabular-nums">
              {completedPlaylists}
            </p>
            <p className="text-xs text-ink-muted mt-1">
              Daily goal: {user.dailyGoalMinutes}m (optional)
            </p>
          </div>
        </div>

        {/* Activity Chart */}
        <section className="rounded-2xl border border-border bg-surface p-5 md:p-6 shadow-subtle space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display font-semibold text-lg text-ink">Learning Activity</h2>
              <p className="text-xs text-ink-muted">Time spent watching lectures and reviewing notes</p>
            </div>
            <div className="inline-flex rounded-full border border-border bg-surface-secondary/70 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setRange('week')}
                className={`px-3 py-1 rounded-full font-medium transition-colors ${
                  range === 'week' ? 'bg-surface text-ink shadow-subtle' : 'text-ink-muted'
                }`}
              >
                Weekly
              </button>
              <button
                type="button"
                onClick={() => setRange('month')}
                className={`px-3 py-1 rounded-full font-medium transition-colors ${
                  range === 'month' ? 'bg-surface text-ink shadow-subtle' : 'text-ink-muted'
                }`}
              >
                Monthly
              </button>
            </div>
          </div>

          {range === 'week' ? (
            <div className="grid grid-cols-7 gap-3 items-end h-40 pt-4">
              {WEEKLY_ACTIVITY.map((d) => {
                const hPct = Math.max(12, Math.round((d.minutes / maxWeek) * 100));
                return (
                  <div key={d.day} className="flex flex-col items-center gap-2 h-full justify-end">
                    <span className="text-[10px] font-mono tabular-nums text-ink-muted">{d.minutes}m</span>
                    <div
                      className={`w-full max-w-[44px] rounded-lg ${
                        d.minutes === maxWeek ? 'bg-secondary' : 'bg-pastel-sky-soft dark:bg-pastel-sky/30'
                      }`}
                      style={{ height: `${hPct}%` }}
                    />
                    <span className="text-xs text-ink-muted">{d.day}</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-5 items-end h-40 pt-4">
              {MONTHLY_ACTIVITY.map((w) => {
                const hPct = Math.max(15, Math.round((w.hours / maxMonth) * 100));
                return (
                  <div key={w.label} className="flex flex-col items-center gap-2 h-full justify-end">
                    <span className="text-[11px] font-mono tabular-nums text-ink-muted">{w.hours}h</span>
                    <div
                      className="w-full max-w-[80px] rounded-lg bg-pastel-sage"
                      style={{ height: `${hPct}%` }}
                    />
                    <span className="text-xs text-ink-muted">{w.label}</span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Bottom Grid: Subject-wise Completion + Milestones */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <section className="lg:col-span-7 rounded-2xl border border-border bg-surface p-5 md:p-6 shadow-subtle space-y-4">
            <h2 className="font-display font-semibold text-lg text-ink">Subject-wise Completion</h2>
            <div className="space-y-4">
              {subjects.map((sub) => {
                const subPls = playlists.filter((p) => p.subjectId === sub.id);
                const tot = subPls.reduce((s, p) => s + p.lectures.length, 0);
                const done = subPls.reduce((s, p) => s + p.lectures.filter((l) => l.completed).length, 0);
                const pct = tot > 0 ? Math.round((done / tot) * 100) : 0;
                const tone = getToneClasses(sub.tone);
                return (
                  <div key={sub.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-ink">{sub.name}</span>
                      <span className="font-mono tabular-nums text-xs text-ink-muted">
                        {done}/{tot} · {pct}%
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-surface-secondary overflow-hidden">
                      <div className={`h-full rounded-full ${tone.bar}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="lg:col-span-5 rounded-2xl border border-border bg-surface p-5 md:p-6 shadow-subtle space-y-4">
            <h2 className="font-display font-semibold text-lg text-ink">Personal Milestones</h2>
            <div className="space-y-3">
              {INITIAL_MILESTONES.map((ms) => {
                const tone = getToneClasses(ms.tone);
                const Icon =
                  ms.icon === 'award'
                    ? Award
                    : ms.icon === 'book'
                      ? BookOpen
                      : ms.icon === 'clock'
                        ? Clock
                        : CheckCircle2;
                return (
                  <div
                    key={ms.id}
                    className={`rounded-card p-3.5 flex items-center gap-3 ${tone.softBg}`}
                  >
                    <span className={`h-9 w-9 rounded-lg bg-surface/70 inline-flex items-center justify-center ${tone.text}`}>
                      <Icon className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-ink">{ms.title}</p>
                      <p className="text-xs text-ink-muted">Reached {ms.achievedDate}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </AppShell>
  );
};
