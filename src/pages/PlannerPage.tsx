import React, { useState } from 'react';
import { Bell, CalendarDays, Check, Plus, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AppShell } from '../components/AppShell';
import { getToneClasses } from '../data/sampleData';

const WEEK_DAYS = [
  { label: 'M', date: '2026-12-21', num: '21' },
  { label: 'T', date: '2026-12-22', num: '22' },
  { label: 'W', date: '2026-12-23', num: '23' },
  { label: 'T', date: '2026-12-24', num: '24' },
  { label: 'F', date: '2026-12-25', num: '25' },
  { label: 'S', date: '2026-12-26', num: '26' },
  { label: 'S', date: '2026-12-27', num: '27' },
];

export const PlannerPage: React.FC = () => {
  const { subjects, playlists, tasks, addTask, toggleTaskComplete, rescheduleTask, deleteTask } = useApp();
  const [selectedDate, setSelectedDate] = useState('2026-12-27');
  const [modalOpen, setModalOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? 'sub-ee');
  const [durationMin, setDurationMin] = useState(30);
  const [taskDate, setTaskDate] = useState('2026-12-27');
  const [reminder, setReminder] = useState(false);
  const [lectureRef, setLectureRef] = useState('');

  const todaysTasks = tasks.filter((t) => t.date === selectedDate);
  const upcomingTasks = tasks
    .filter((t) => t.date > selectedDate)
    .sort((a, b) => a.date.localeCompare(b.date));

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addTask({
      title: title.trim(),
      subjectId,
      date: taskDate,
      durationMin,
      reminder,
      lectureId: lectureRef || undefined,
      completed: false,
    });
    setTitle('');
    setModalOpen(false);
  };

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto px-4 md:px-6 py-6 md:py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="font-display font-bold text-[26px] md:text-[28px] text-ink">Study Planner</h1>
            <p className="text-sm text-ink-muted mt-0.5">
              Plan gently and reschedule any session freely—learning happens at your own pace.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-btn bg-primary text-primary-foreground text-xs font-medium hover:bg-primary-hover transition-colors self-start sm:self-auto"
          >
            <Plus className="h-3.5 w-3.5" />
            Add study task
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Calendar Panel */}
          <section className="lg:col-span-5 rounded-2xl border border-border bg-surface p-5 shadow-subtle space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-primary" />
                <h2 className="font-display font-semibold text-base text-ink">December 2026</h2>
              </div>
              <span className="text-xs text-ink-muted">Week 52</span>
            </div>

            <div className="grid grid-cols-7 gap-2 text-center">
              {WEEK_DAYS.map((d) => {
                const isSelected = selectedDate === d.date;
                const hasTask = tasks.some((t) => t.date === d.date);
                return (
                  <button
                    key={d.date}
                    type="button"
                    onClick={() => setSelectedDate(d.date)}
                    className={`flex flex-col items-center gap-1.5 py-2.5 rounded-xl border transition-colors ${
                      isSelected
                        ? 'bg-pastel-sage-soft border-pastel-sage text-pastel-sage-ink font-semibold'
                        : 'border-transparent hover:bg-surface-secondary text-ink-muted'
                    }`}
                  >
                    <span className="text-[11px]">{d.label}</span>
                    <span className="text-sm font-mono tabular-nums text-ink">{d.num}</span>
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        hasTask ? 'bg-secondary' : 'bg-transparent'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            <p className="text-xs text-ink-muted leading-relaxed pt-2 border-t border-border">
              No penalties for moving tasks. Shift sessions to tomorrow whenever you need rest.
            </p>
          </section>

          {/* Today + Upcoming */}
          <div className="lg:col-span-7 space-y-5">
            <section className="rounded-2xl border border-border bg-surface p-5 shadow-subtle space-y-3.5">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-semibold text-lg text-ink">
                  {selectedDate === '2026-12-27' ? "Today's Study Plan" : `Plan for ${selectedDate}`}
                </h2>
                <span className="text-xs text-ink-muted font-mono tabular-nums">
                  {todaysTasks.filter((t) => t.completed).length}/{todaysTasks.length} done
                </span>
              </div>

              {todaysTasks.length === 0 ? (
                <p className="text-sm text-ink-muted py-4 text-center">
                  No lectures scheduled for this day — take your time or add a light session.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {todaysTasks.map((t) => {
                    const sub = subjects.find((s) => s.id === t.subjectId);
                    const tone = getToneClasses(sub?.tone ?? 'sage');
                    return (
                      <div
                        key={t.id}
                        className={`rounded-card border p-3.5 flex items-center gap-3 transition-colors ${
                          t.completed
                            ? 'bg-pastel-sage-soft/50 border-pastel-sage/40'
                            : `${tone.softBg} ${tone.border}`
                        }`}
                      >
                        <button
                          type="button"
                          aria-label={t.completed ? 'Mark incomplete' : 'Mark complete'}
                          onClick={() => toggleTaskComplete(t.id)}
                          className={`h-5 w-5 rounded-full border inline-flex items-center justify-center shrink-0 ${
                            t.completed
                              ? 'bg-primary border-primary text-primary-foreground'
                              : 'border-border bg-surface'
                          }`}
                        >
                          {t.completed && <Check className="h-3 w-3" strokeWidth={2.8} />}
                        </button>
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm font-medium ${t.completed ? 'line-through text-ink-muted' : 'text-ink'}`}>
                            {t.title}
                          </p>
                          <p className="text-xs text-ink-muted flex items-center gap-2 mt-0.5">
                            <span>{sub?.name ?? 'General'}</span>
                            <span>· {t.durationMin} min</span>
                            {t.reminder && <Bell className="h-3 w-3 text-secondary" />}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {!t.completed && (
                            <button
                              type="button"
                              onClick={() => rescheduleTask(t.id, '2026-12-28')}
                              className="px-2.5 py-1 rounded-btn border border-border bg-surface text-[11px] font-medium text-ink-muted hover:text-ink"
                            >
                              Reschedule
                            </button>
                          )}
                          <button
                            type="button"
                            aria-label="Delete task"
                            onClick={() => deleteTask(t.id)}
                            className="h-7 w-7 inline-flex items-center justify-center rounded-btn text-ink-muted hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-border bg-surface p-5 shadow-subtle space-y-3">
              <h2 className="font-display font-semibold text-base text-ink">Upcoming Sessions</h2>
              {upcomingTasks.length === 0 ? (
                <p className="text-xs text-ink-muted">Nothing queued ahead yet.</p>
              ) : (
                <div className="space-y-2">
                  {upcomingTasks.map((t) => {
                    const sub = subjects.find((s) => s.id === t.subjectId);
                    const tone = getToneClasses(sub?.tone ?? 'sky');
                    return (
                      <div
                        key={t.id}
                        className="rounded-card border border-border bg-canvas px-4 py-3 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-ink truncate">
                            {t.date.slice(5)} · {t.title}
                          </p>
                          <p className="text-xs text-ink-muted">{sub?.name}</p>
                        </div>
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono font-medium shrink-0 ${tone.softBg} ${tone.text}`}>
                          {t.durationMin} min
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </div>
      </div>

      {/* Add Task Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/25 dark:bg-black/45">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-popover space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display font-semibold text-lg text-ink">Add Study Task</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="h-8 w-8 inline-flex items-center justify-center rounded-btn text-ink-muted hover:bg-surface-secondary"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1">Task title</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Finish RLC Series Circuit"
                className="w-full h-10 px-3 rounded-btn border border-border bg-canvas text-sm text-ink focus:border-primary focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1">Subject</label>
                <select
                  value={subjectId}
                  onChange={(e) => setSubjectId(e.target.value)}
                  className="w-full h-10 px-2.5 rounded-btn border border-border bg-canvas text-xs text-ink"
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1">Duration (min)</label>
                <input
                  type="number"
                  min={5}
                  max={240}
                  value={durationMin}
                  onChange={(e) => setDurationMin(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-btn border border-border bg-canvas text-sm font-mono text-ink"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1">Date</label>
                <input
                  type="date"
                  value={taskDate}
                  onChange={(e) => setTaskDate(e.target.value)}
                  className="w-full h-10 px-3 rounded-btn border border-border bg-canvas text-xs text-ink"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1">Lecture (optional)</label>
                <select
                  value={lectureRef}
                  onChange={(e) => setLectureRef(e.target.value)}
                  className="w-full h-10 px-2.5 rounded-btn border border-border bg-canvas text-xs text-ink"
                >
                  <option value="">None</option>
                  {playlists.flatMap((p) =>
                    p.lectures.slice(0, 3).map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.title}
                      </option>
                    ))
                  )}
                </select>
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-ink-muted cursor-pointer">
              <input
                type="checkbox"
                checked={reminder}
                onChange={(e) => setReminder(e.target.checked)}
                className="accent-[#526F60]"
              />
              Gentle optional reminder
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="h-9 px-4 rounded-btn border border-border text-xs font-medium text-ink-muted hover:text-ink"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-9 px-4 rounded-btn bg-primary text-primary-foreground text-xs font-medium hover:bg-primary-hover"
              >
                Save Task
              </button>
            </div>
          </form>
        </div>
      )}
    </AppShell>
  );
};
